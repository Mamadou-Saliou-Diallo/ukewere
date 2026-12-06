
const bcrypt = require("bcryptjs");
const pool = require("../config/db");

async function createAdmin() {
  try {
    const fullName = "Mamadou Saliou Diallo";
    const email = "kewere097@gmail.com";
    const password = process.env.ADMIN_PASSWORD;

    // Vérifier le mot de passe
    if (!password || password.length < 12) {
      throw new Error(
        "Le mot de passe doit contenir au moins 12 caractères."
      );
    }

    // Vérifier si l'administrateur existe déjà
    const existingAdmin = await pool.query(
      "SELECT id FROM admins WHERE email = $1",
      [email]
    );

    if (existingAdmin.rows.length > 0) {
      console.log("Cet administrateur existe déjà.");
      return;
    }

    // Chiffrer le mot de passe
    const passwordHash = await bcrypt.hash(password, 12);

    // Enregistrer l'administrateur
    const result = await pool.query(
      `INSERT INTO admins (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, full_name, email, created_at`,
      [fullName, email, passwordHash]
    );

    console.log("Administrateur créé avec succès !");
    console.log(result.rows[0]);

  }  catch (error) {
  console.error("Erreur détaillée :", error);
  }finally {
    await pool.end();
  }
}

createAdmin();
