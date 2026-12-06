
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const pool = require("./config/db");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ==========================================
// OUTILS DE VALIDATION
// ==========================================

function isValidId(value) {
  return /^\d+$/.test(String(value)) && Number(value) > 0;
}

const PAYMENT_METHODS = [
  "cash",
  "wave",
  "orange_money",
  "bank_transfer",
  "other"
];

const PAYMENT_STATUSES = [
  "pending",
  "confirmed",
  "cancelled"
];

// ==========================================
// MIDDLEWARE : AUTHENTIFICATION JWT
// ==========================================

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Authentification requise."
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      message: "Configuration JWT manquante."
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (error, admin) => {
    if (error) {
      return res.status(403).json({
        message: "Token invalide ou expiré."
      });
    }

    if (admin.role !== "admin") {
      return res.status(403).json({
        message: "Accès réservé aux administrateurs."
      });
    }

    req.admin = admin;
    next();
  });
}

// ==========================================
// ROUTE D'ACCUEIL
// ==========================================

app.get("/", (req, res) => {
  res.json({
    message: "Bienvenue sur l'API KÉWÉRÉ !",
    status: "Serveur opérationnel"
  });
});

// ==========================================
// TEST CONNEXION POSTGRESQL
// ==========================================

app.get("/api/health/db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      message: "Connexion PostgreSQL réussie !",
      database: "Neon PostgreSQL",
      time: result.rows[0].now
    });
  } catch (error) {
    console.error("Erreur PostgreSQL :", error);

    res.status(500).json({
      message: "Erreur de connexion à la base de données.",
      code: error.code || "UNKNOWN"
    });
  }
});

// ==========================================
// AUTHENTIFICATION ADMINISTRATEUR
// ==========================================

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Veuillez renseigner votre email et votre mot de passe."
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "La clé secrète JWT n'est pas configurée."
      });
    }

    const result = await pool.query(
      `SELECT id, full_name, email, password_hash
       FROM admins
       WHERE email = $1`,
      [email.trim().toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: "Email ou mot de passe incorrect."
      });
    }

    const admin = result.rows[0];

    const passwordIsValid = await bcrypt.compare(
      password,
      admin.password_hash
    );

    if (!passwordIsValid) {
      return res.status(401).json({
        message: "Email ou mot de passe incorrect."
      });
    }

    const token = jwt.sign(
      {
        id: admin.id,
        email: admin.email,
        role: "admin"
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).json({
      message: "Connexion réussie !",
      token,
      admin: {
        id: admin.id,
        full_name: admin.full_name,
        email: admin.email
      }
    });

  } catch (error) {
    console.error("Erreur de connexion :", error);

    res.status(500).json({
      message: "Erreur lors de la connexion."
    });
  }
});

// ==========================================
// VÉRIFIER LE TOKEN ADMINISTRATEUR
// ==========================================

app.get("/api/auth/me", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email
       FROM admins
       WHERE id = $1`,
      [req.admin.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Administrateur introuvable."
      });
    }

    res.json({
      message: "Authentification valide.",
      admin: result.rows[0]
    });

  } catch (error) {
    console.error("Erreur de vérification :", error);

    res.status(500).json({
      message: "Impossible de vérifier l'administrateur."
    });
  }
});

// ==========================================
// GESTION DES MEMBRES
// ==========================================

// RÉCUPÉRER LES MEMBRES

app.get("/api/members", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM members ORDER BY id DESC"
    );

    res.json({
      message: "Liste des membres récupérée avec succès.",
      total: result.rows.length,
      members: result.rows
    });

  } catch (error) {
    console.error("Erreur récupération membres :", error);

    res.status(500).json({
      message: "Erreur lors de la récupération des membres."
    });
  }
});

// AJOUTER UN MEMBRE

app.post("/api/members", authenticateToken, async (req, res) => {
  try {
    const { full_name, phone, email, address } = req.body;

    if (typeof full_name !== "string" || !full_name.trim()) {
      return res.status(400).json({
        message: "Le nom complet est obligatoire."
      });
    }

    const result = await pool.query(
      `INSERT INTO members
       (full_name, phone, email, address)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        full_name.trim(),
        typeof phone === "string" ? phone.trim() || null : null,
        typeof email === "string" ? email.trim() || null : null,
        typeof address === "string" ? address.trim() || null : null
      ]
    );

    res.status(201).json({
      message: "Membre ajouté avec succès !",
      member: result.rows[0]
    });

  } catch (error) {
    console.error("Erreur ajout membre :", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "Ce numéro de téléphone ou cette adresse e-mail existe déjà."
      });
    }

    res.status(500).json({
      message: "Erreur lors de l'ajout du membre."
    });
  }
});

// MODIFIER UN MEMBRE

app.put("/api/members/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, phone, email, address } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Identifiant du membre invalide."
      });
    }

    if (typeof full_name !== "string" || !full_name.trim()) {
      return res.status(400).json({
        message: "Le nom complet est obligatoire."
      });
    }

    const result = await pool.query(
      `UPDATE members
       SET full_name = $2,
           phone = $3,
           email = $4,
           address = $5
       WHERE id = $1
       RETURNING *`,
      [
        Number(id),
        full_name.trim(),
        typeof phone === "string" ? phone.trim() || null : null,
        typeof email === "string" ? email.trim() || null : null,
        typeof address === "string" ? address.trim() || null : null
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Membre introuvable."
      });
    }

    res.json({
      message: "Membre modifié avec succès !",
      member: result.rows[0]
    });

  } catch (error) {
    console.error("Erreur modification membre :", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "Ce numéro de téléphone ou cette adresse e-mail existe déjà."
      });
    }

    res.status(500).json({
      message: "Erreur lors de la modification du membre."
    });
  }
});

// SUPPRIMER UN MEMBRE

app.delete("/api/members/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Identifiant du membre invalide."
      });
    }

    const result = await pool.query(
      `DELETE FROM members
       WHERE id = $1
       RETURNING *`,
      [Number(id)]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Membre introuvable."
      });
    }

    res.json({
      message: "Membre supprimé avec succès !",
      member: result.rows[0]
    });

  } catch (error) {
    console.error("Erreur suppression membre :", error);

    if (error.code === "23503") {
      return res.status(409).json({
        message: "Impossible de supprimer ce membre car il possède des données associées."
      });
    }

    res.status(500).json({
      message: "Erreur lors de la suppression du membre."
    });
  }
});

// ==========================================
// GESTION DES COTISATIONS
// ==========================================

// RÉCUPÉRER LES COTISATIONS

app.get("/api/contributions", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, a.full_name AS admin_name
       FROM contributions c
       JOIN admins a ON c.created_by = a.id
       ORDER BY c.id DESC`
    );

    res.json({
      message: "Liste des cotisations récupérée avec succès.",
      total: result.rows.length,
      contributions: result.rows
    });

  } catch (error) {
    console.error("Erreur récupération cotisations :", error);

    res.status(500).json({
      message: "Erreur lors de la récupération des cotisations."
    });
  }
});

// RÉCUPÉRER UNE COTISATION

app.get("/api/contributions/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Identifiant de cotisation invalide."
      });
    }

    const result = await pool.query(
      "SELECT * FROM contributions WHERE id = $1",
      [Number(id)]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Cotisation introuvable."
      });
    }

    res.json({
      message: "Cotisation récupérée avec succès.",
      contribution: result.rows[0]
    });

  } catch (error) {
    console.error("Erreur récupération cotisation :", error);

    res.status(500).json({
      message: "Erreur lors de la récupération de la cotisation."
    });
  }
});

// CRÉER UNE COTISATION

app.post("/api/contributions", authenticateToken, async (req, res) => {
  try {
    const { title, description, amount, due_date, status } = req.body;
    const numericAmount = Number(amount);
    const validStatuses = ["draft", "active", "closed"];

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        message: "Le titre de la cotisation est obligatoire."
      });
    }

    if (
      amount === undefined ||
      amount === null ||
      amount === "" ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return res.status(400).json({
        message: "Le montant doit être supérieur à zéro."
      });
    }

    if (status !== undefined && !validStatuses.includes(status)) {
      return res.status(400).json({
        message: "Statut de cotisation invalide."
      });
    }

    if (
      due_date &&
      (
        typeof due_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(due_date) ||
        !Number.isFinite(Date.parse(due_date)) ||
        new Date(due_date).toISOString().slice(0, 10) !== due_date
      )
    ) {
      return res.status(400).json({
        message: "La date doit être au format YYYY-MM-DD."
      });
    }

    const result = await pool.query(
      `INSERT INTO contributions
       (title, description, amount, due_date, status, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        title.trim(),
        typeof description === "string" ? description.trim() || null : null,
        numericAmount,
        due_date || null,
        status || "draft",
        req.admin.id
      ]
    );

    res.status(201).json({
      message: "Cotisation créée avec succès !",
      contribution: result.rows[0]
    });

  } catch (error) {
    console.error("Erreur création cotisation :", error);

    res.status(500).json({
      message: "Erreur lors de la création de la cotisation."
    });
  }
});

// MODIFIER UNE COTISATION

app.put("/api/contributions/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, amount, due_date, status } = req.body;
    const numericAmount = Number(amount);
    const validStatuses = ["draft", "active", "closed"];

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Identifiant de cotisation invalide."
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        message: "Le titre de la cotisation est obligatoire."
      });
    }

    if (
      amount === undefined ||
      amount === null ||
      amount === "" ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return res.status(400).json({
        message: "Le montant doit être supérieur à zéro."
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        message: "Statut de cotisation invalide."
      });
    }

    if (
      due_date &&
      (
        typeof due_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(due_date) ||
        !Number.isFinite(Date.parse(due_date)) ||
        new Date(due_date).toISOString().slice(0, 10) !== due_date
      )
    ) {
      return res.status(400).json({
        message: "La date doit être au format YYYY-MM-DD."
      });
    }

    const result = await pool.query(
      `UPDATE contributions
       SET title = $2,
           description = $3,
           amount = $4,
           due_date = $5,
           status = $6
       WHERE id = $1
       RETURNING *`,
      [
        Number(id),
        title.trim(),
        typeof description === "string" ? description.trim() || null : null,
        numericAmount,
        due_date || null,
        status
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Cotisation introuvable."
      });
    }

    res.json({
      message: "Cotisation modifiée avec succès !",
      contribution: result.rows[0]
    });

  } catch (error) {
    console.error("Erreur modification cotisation :", error);

    res.status(500).json({
      message: "Erreur lors de la modification de la cotisation."
    });
  }
});

// SUPPRIMER UNE COTISATION

app.delete("/api/contributions/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Identifiant de cotisation invalide."
      });
    }

    const result = await pool.query(
      `DELETE FROM contributions
       WHERE id = $1
       RETURNING *`,
      [Number(id)]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Cotisation introuvable."
      });
    }

    res.json({
      message: "Cotisation supprimée avec succès !",
      contribution: result.rows[0]
    });

  } catch (error) {
    console.error("Erreur suppression cotisation :", error);

    if (error.code === "23503") {
      return res.status(409).json({
        message: "Impossible de supprimer cette cotisation car des données y sont associées."
      });
    }

    res.status(500).json({
      message: "Erreur lors de la suppression de la cotisation."
    });
  }
});

// ==========================================
// GESTION DES ASSOCIATIONS MEMBRES-COTISATIONS
// ==========================================

// RÉCUPÉRER TOUTES LES ASSOCIATIONS

app.get("/api/contribution-members", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        cm.id,
        cm.contribution_id,
        c.title AS contribution_title,
        cm.member_id,
        m.full_name AS member_name,
        cm.amount_due,
        cm.status
      FROM contribution_members cm
      JOIN contributions c ON c.id = cm.contribution_id
      JOIN members m ON m.id = cm.member_id
      ORDER BY cm.id DESC
    `);

    res.json({
      message: "Liste des associations récupérée avec succès.",
      total: result.rows.length,
      associations: result.rows
    });

  } catch (error) {
    console.error("Erreur récupération associations :", error);

    res.status(500).json({
      message: "Erreur lors de la récupération des associations."
    });
  }
});

// ASSOCIER UN MEMBRE À UNE COTISATION

app.post("/api/contribution-members", authenticateToken, async (req, res) => {
  try {
    const { contribution_id, member_id, amount_due } = req.body;

    const numericContributionId = Number(contribution_id);
    const numericMemberId = Number(member_id);
    const numericAmount = Number(amount_due);

    if (
      !Number.isSafeInteger(numericContributionId) ||
      numericContributionId <= 0 ||
      !Number.isSafeInteger(numericMemberId) ||
      numericMemberId <= 0 ||
      amount_due === undefined ||
      amount_due === null ||
      amount_due === "" ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return res.status(400).json({
        message: "Veuillez fournir une cotisation, un membre et un montant valides."
      });
    }

    const contribution = await pool.query(
      "SELECT id FROM contributions WHERE id = $1",
      [numericContributionId]
    );

    if (contribution.rows.length === 0) {
      return res.status(404).json({
        message: "Cotisation introuvable."
      });
    }

    const member = await pool.query(
      "SELECT id FROM members WHERE id = $1",
      [numericMemberId]
    );

    if (member.rows.length === 0) {
      return res.status(404).json({
        message: "Membre introuvable."
      });
    }

    const result = await pool.query(
      `INSERT INTO contribution_members
       (contribution_id, member_id, amount_due, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING *`,
      [numericContributionId, numericMemberId, numericAmount]
    );

    res.status(201).json({
      message: "Membre associé à la cotisation avec succès.",
      association: result.rows[0]
    });

  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Ce membre est déjà associé à cette cotisation."
      });
    }

    console.error("Erreur association membre-cotisation :", error);

    res.status(500).json({
      message: "Erreur lors de l'association du membre."
    });
  }
});

// ==========================================
// GESTION DES PAIEMENTS
// ==========================================

// RÉCUPÉRER TOUS LES PAIEMENTS

app.get("/api/payments", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.id,
        p.amount,
        p.payment_method,
        p.status,
        p.reference,
        p.payment_date,
        m.id AS member_id,
        m.full_name AS member_name,
        c.id AS contribution_id,
        c.title AS contribution_title,
        cm.id AS contribution_member_id
      FROM payments p
      INNER JOIN contribution_members cm
        ON p.contribution_member_id = cm.id
      INNER JOIN members m
        ON cm.member_id = m.id
      INNER JOIN contributions c
        ON cm.contribution_id = c.id
      ORDER BY p.payment_date DESC NULLS LAST, p.id DESC
    `);

    res.json({
      message: "Liste des paiements récupérée avec succès.",
      total: result.rows.length,
      payments: result.rows
    });

  } catch (error) {
    console.error("Erreur récupération paiements :", error);

    res.status(500).json({
      message: "Erreur lors de la récupération des paiements."
    });
  }
});

// RÉCUPÉRER LE BILAN DES COTISATIONS PAR MEMBRE

app.get("/api/payment-summary", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        cm.id AS contribution_member_id,
        cm.member_id,
        m.full_name AS member_name,
        cm.contribution_id,
        c.title AS contribution_title,
        cm.amount_due,
        COALESCE(
          SUM(p.amount) FILTER (WHERE p.status = 'confirmed'),
          0
        ) AS total_paid,
        GREATEST(
          cm.amount_due - COALESCE(
            SUM(p.amount) FILTER (WHERE p.status = 'confirmed'),
            0
          ),
          0
        ) AS remaining_amount,
        COALESCE(
          SUM(p.amount) FILTER (WHERE p.status = 'pending'),
          0
        ) AS pending_amount,
        cm.status
      FROM contribution_members cm
      INNER JOIN members m ON m.id = cm.member_id
      INNER JOIN contributions c ON c.id = cm.contribution_id
      LEFT JOIN payments p
        ON p.contribution_member_id = cm.id
      GROUP BY
        cm.id,
        cm.member_id,
        m.full_name,
        cm.contribution_id,
        c.title,
        cm.amount_due,
        cm.status
      ORDER BY m.full_name ASC
    `);

    const totals = result.rows.reduce(
      (acc, row) => {
        acc.total_due += Number(row.amount_due);
        acc.total_paid += Number(row.total_paid);
        acc.total_remaining += Number(row.remaining_amount);
        acc.total_pending += Number(row.pending_amount);
        return acc;
      },
      {
        total_due: 0,
        total_paid: 0,
        total_remaining: 0,
        total_pending: 0
      }
    );

    res.json({
      message: "Bilan des cotisations récupéré avec succès.",
      totals,
      total: result.rows.length,
      summary: result.rows
    });

  } catch (error) {
    console.error("Erreur bilan paiements :", error);

    res.status(500).json({
      message: "Erreur lors du calcul du bilan des cotisations."
    });
  }
});

// ENREGISTRER UN NOUVEAU PAIEMENT

app.post("/api/payments", authenticateToken, async (req, res) => {
  let client;

  try {
    const {
      contribution_member_id,
      amount,
      payment_method,
      reference
    } = req.body;

    const numericId = Number(contribution_member_id);
    const numericAmount = Number(amount);

    if (!Number.isSafeInteger(numericId) || numericId <= 0) {
      return res.status(400).json({
        message: "Identifiant de l'association invalide."
      });
    }

    if (
      amount === undefined ||
      amount === null ||
      amount === "" ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return res.status(400).json({
        message: "Le montant doit être supérieur à zéro."
      });
    }

    if (
      typeof payment_method !== "string" ||
      !PAYMENT_METHODS.includes(payment_method)
    ) {
      return res.status(400).json({
        message: "Mode de paiement invalide."
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");

    // Verrouiller l'association pour éviter les dépassements concurrents
    const association = await client.query(
      `SELECT id, amount_due
       FROM contribution_members
       WHERE id = $1
       FOR UPDATE`,
      [numericId]
    );

    if (association.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Association entre le membre et la cotisation introuvable."
      });
    }

    const amountDue = Number(association.rows[0].amount_due);

    // Les paiements en attente réservent également une partie du montant dû.
    // Les paiements annulés ne sont pas pris en compte.
    const totals = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS reserved_amount
       FROM payments
       WHERE contribution_member_id = $1
       AND status IN ('pending', 'confirmed')`,
      [numericId]
    );

    const reservedAmount = Number(totals.rows[0].reserved_amount);
    const remainingReserved = amountDue - reservedAmount;

    if (numericAmount > remainingReserved) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "Le montant dépasse le reste disponible.",
        amount_due: amountDue,
        already_reserved: reservedAmount,
        remaining_amount: Math.max(remainingReserved, 0)
      });
    }

    const result = await client.query(
      `INSERT INTO payments (
        contribution_member_id,
        amount,
        payment_method,
        status,
        reference,
        recorded_by
      )
      VALUES ($1, $2, $3, 'pending', $4, $5)
      RETURNING *`,
      [
        numericId,
        numericAmount,
        payment_method,
        typeof reference === "string"
          ? reference.trim() || null
          : null,
        req.admin.id
      ]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Paiement enregistré avec succès. En attente de confirmation.",
      payment: result.rows[0]
    });

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Erreur enregistrement paiement :", error);

    if (error.code === "23503") {
      return res.status(400).json({
        message: "Une référence membre, cotisation ou administrateur est invalide."
      });
    }

    res.status(500).json({
      message: "Erreur lors de l'enregistrement du paiement."
    });

  } finally {
    if (client) client.release();
  }
});

// CONFIRMER OU ANNULER UN PAIEMENT

app.patch("/api/payments/:id/status", authenticateToken, async (req, res) => {
  let client;

  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Identifiant du paiement invalide."
      });
    }

    if (!PAYMENT_STATUSES.includes(status)) {
      return res.status(400).json({
        message: "Statut de paiement invalide."
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");

    // Identifier l'association liée au paiement
    const paymentInfo = await client.query(
      `SELECT contribution_member_id
       FROM payments
       WHERE id = $1`,
      [Number(id)]
    );

    if (paymentInfo.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Paiement introuvable."
      });
    }

    const associationId = paymentInfo.rows[0].contribution_member_id;

    // Verrouiller l'association
    const association = await client.query(
      `SELECT id, amount_due
       FROM contribution_members
       WHERE id = $1
       FOR UPDATE`,
      [associationId]
    );

    if (association.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Association introuvable."
      });
    }

    // Verrouiller le paiement
    const paymentResult = await client.query(
      `SELECT id, amount, status
       FROM payments
       WHERE id = $1
       FOR UPDATE`,
      [Number(id)]
    );

    if (paymentResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Paiement introuvable."
      });
    }

    // Calculer le total confirmé en tenant compte du nouveau statut
    const paymentAmount = Number(paymentResult.rows[0].amount);
    const amountDue = Number(association.rows[0].amount_due);

    const confirmedTotals = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_paid
       FROM payments
       WHERE contribution_member_id = $1
       AND status = 'confirmed'
       AND id <> $2`,
      [associationId, Number(id)]
    );

    let totalPaid = Number(confirmedTotals.rows[0].total_paid);

    if (status === "confirmed") {
      totalPaid += paymentAmount;
    }

    if (totalPaid > amountDue) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        message: "La confirmation dépasserait le montant dû.",
        amount_due: amountDue,
        total_paid: totalPaid
      });
    }

    await client.query(
      `UPDATE payments
       SET status = $2
       WHERE id = $1`,
      [Number(id), status]
    );

    // Mettre à jour automatiquement le statut de l'association
    let associationStatus = "pending";

    if (totalPaid >= amountDue) {
      associationStatus = "paid";
    } else if (totalPaid > 0) {
      associationStatus = "partial";
    }

    await client.query(
      `UPDATE contribution_members
       SET status = $2
       WHERE id = $1`,
      [associationId, associationStatus]
    );

    await client.query("COMMIT");

    res.json({
      message: "Statut du paiement mis à jour avec succès.",
      payment_status: status,
      total_paid: totalPaid,
      amount_due: amountDue,
      remaining_amount: Math.max(amountDue - totalPaid, 0),
      association_status: associationStatus
    });

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Erreur modification statut paiement :", error);

    res.status(500).json({
      message: "Erreur lors de la modification du statut du paiement."
    });

  } finally {
    if (client) client.release();
  }
});

// ==========================================
// DÉMARRAGE DU SERVEUR
// ==========================================

app.listen(PORT, () => {
  console.log(`Serveur KÉWÉRÉ démarré sur le port ${PORT}`);
});
