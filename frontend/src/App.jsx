
import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "https://kewere-backend.onrender.com";

const EMPTY_MEMBER = {
  full_name: "",
  phone: "",
  email: "",
  address: "",
};

const EMPTY_CONTRIBUTION = {
  title: "",
  description: "",
  amount: "",
  due_date: "",
  status: "draft",
};

const EMPTY_ASSOCIATION = {
  member_id: "",
  contribution_id: "",
  amount_due: "",
};

const EMPTY_PAYMENT = {
  contribution_member_id: "",
  amount: "",
  payment_method: "wave",
  reference: "",
};

function App() {
  // ==========================================
  // AUTHENTIFICATION
  // ==========================================

  const [token, setToken] = useState(
    () => sessionStorage.getItem("kewere_token") || ""
  );

  const [admin, setAdmin] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("kewere_admin")) || null;
    } catch {
      return null;
    }
  });

  const [email, setEmail] = useState("kewere097@gmail.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ==========================================
  // ÉTATS DES MEMBRES
  // ==========================================

  const [members, setMembers] = useState([]);
  const [membersCount, setMembersCount] = useState(null);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState("");

  const [memberForm, setMemberForm] = useState(EMPTY_MEMBER);
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [memberSaving, setMemberSaving] = useState(false);
  const [memberMessage, setMemberMessage] = useState("");

  // ==========================================
  // ÉTATS DES COTISATIONS
  // ==========================================

  const [contributions, setContributions] = useState([]);
  const [contributionsCount, setContributionsCount] = useState(null);
  const [contributionsLoading, setContributionsLoading] = useState(false);
  const [contributionsError, setContributionsError] = useState("");

  const [contributionForm, setContributionForm] =
    useState(EMPTY_CONTRIBUTION);

  const [editingContributionId, setEditingContributionId] = useState(null);
  const [contributionSaving, setContributionSaving] = useState(false);
  const [contributionMessage, setContributionMessage] = useState("");

  // ==========================================
  // ÉTATS DES ASSOCIATIONS
  // ==========================================

  const [associations, setAssociations] = useState([]);
  const [associationsLoading, setAssociationsLoading] = useState(false);
  const [associationsError, setAssociationsError] = useState("");
  const [associationMessage, setAssociationMessage] = useState("");

  const [associationForm, setAssociationForm] =
    useState(EMPTY_ASSOCIATION);

  const [associationSaving, setAssociationSaving] = useState(false);

  // ==========================================
  // ÉTATS DES PAIEMENTS
  // ==========================================

  const [payments, setPayments] = useState([]);
  const [paymentsCount, setPaymentsCount] = useState(null);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState("");

  const [paymentForm, setPaymentForm] = useState(EMPTY_PAYMENT);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentMessageType, setPaymentMessageType] = useState("success");

  // ==========================================
  // NAVIGATION
  // ==========================================

  const [activePage, setActivePage] = useState("dashboard");

  // ==========================================
  // OUTIL : FORMATAGE FCFA
  // ==========================================

  function formatMoney(value) {
    return `${Number(value || 0).toLocaleString("fr-FR")} FCFA`;
  }

  // ==========================================
  // CHARGEMENT DES MEMBRES
  // ==========================================

  async function loadMembers(jwt) {
    setMembersLoading(true);
    setMembersError("");

    try {
      const response = await fetch(`${API_URL}/api/members`, {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Erreur de chargement des membres.");
      }

      if (!Array.isArray(data.members)) {
        throw new Error("Format de réponse des membres invalide.");
      }

      setMembers(data.members);
      setMembersCount(Number(data.total ?? data.members.length));
    } catch (err) {
      console.error("Erreur chargement membres :", err);
      setMembersError(err.message);
    } finally {
      setMembersLoading(false);
    }
  }

  // ==========================================
  // CHARGEMENT DES COTISATIONS
  // ==========================================

  async function loadContributions(jwt) {
    setContributionsLoading(true);
    setContributionsError("");

    try {
      const response = await fetch(`${API_URL}/api/contributions`, {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Erreur de chargement des cotisations."
        );
      }

      if (!Array.isArray(data.contributions)) {
        throw new Error("Format de réponse des cotisations invalide.");
      }

      setContributions(data.contributions);
      setContributionsCount(
        Number(data.total ?? data.contributions.length)
      );
    } catch (err) {
      console.error("Erreur chargement cotisations :", err);
      setContributionsError(err.message);
    } finally {
      setContributionsLoading(false);
    }
  }

  // ==========================================
  // CHARGEMENT DES ASSOCIATIONS
  // ==========================================

  async function loadAssociations(jwt) {
    setAssociationsLoading(true);
    setAssociationsError("");

    try {
      const response = await fetch(
        `${API_URL}/api/contribution-members`,
        {
          headers: {
            Authorization: `Bearer ${jwt}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Erreur de chargement des associations."
        );
      }

      if (!Array.isArray(data.associations)) {
        throw new Error("Format de réponse des associations invalide.");
      }

      setAssociations(data.associations);
    } catch (err) {
      console.error("Erreur chargement associations :", err);
      setAssociationsError(err.message);
    } finally {
      setAssociationsLoading(false);
    }
  }

  // ==========================================
  // CHARGEMENT DES PAIEMENTS
  // ==========================================

  async function loadPayments(jwt) {
    setPaymentsLoading(true);
    setPaymentsError("");

    try {
      const response = await fetch(`${API_URL}/api/payments`, {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Erreur de chargement des paiements.");
      }

      if (!Array.isArray(data.payments)) {
        throw new Error("Format de réponse des paiements invalide.");
      }

      setPayments(data.payments);
      setPaymentsCount(Number(data.total ?? data.payments.length));
    } catch (err) {
      console.error("Erreur chargement paiements :", err);
      setPaymentsError(err.message);
    } finally {
      setPaymentsLoading(false);
    }
  }

  // ==========================================
  // RECHARGEMENT DES DONNÉES APRÈS CONNEXION
  // OU RECHARGEMENT DE LA PAGE
  // ==========================================

  useEffect(() => {
    if (!token) return;

    loadMembers(token);
    loadContributions(token);
    loadAssociations(token);
    loadPayments(token);
  }, [token]);

  // ==========================================
  // CONNEXION ADMINISTRATEUR
  // ==========================================

  async function handleLogin(event) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Échec de connexion.");
      }

      if (!data.token) {
        throw new Error("Le serveur n'a pas retourné de jeton.");
      }

      sessionStorage.setItem("kewere_token", data.token);
      sessionStorage.setItem("kewere_admin", JSON.stringify(data.admin));

      setToken(data.token);
      setAdmin(data.admin);
      setPassword("");
    } catch (err) {
      setError(err.message || "Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // DÉCONNEXION
  // ==========================================

  function handleLogout() {
    sessionStorage.removeItem("kewere_token");
    sessionStorage.removeItem("kewere_admin");

    setToken("");
    setAdmin(null);

    setMembers([]);
    setMembersCount(null);
    setMembersError("");

    setContributions([]);
    setContributionsCount(null);
    setContributionsError("");

    setAssociations([]);
    setAssociationsError("");
    setAssociationMessage("");
    setAssociationForm(EMPTY_ASSOCIATION);

    setPayments([]);
    setPaymentsCount(null);
    setPaymentsError("");
    setPaymentForm(EMPTY_PAYMENT);
    setPaymentMessage("");
    setPaymentMessageType("success");

    setMemberForm(EMPTY_MEMBER);
    setEditingMemberId(null);
    setMemberMessage("");

    setContributionForm(EMPTY_CONTRIBUTION);
    setEditingContributionId(null);
    setContributionMessage("");

    setError("");
    setPassword("");
    setActivePage("dashboard");
  }

  // ==========================================
  // GESTION DU FORMULAIRE MEMBRE
  // ==========================================

  function handleMemberChange(event) {
    const { name, value } = event.target;

    setMemberForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function startEditMember(member) {
    setEditingMemberId(member.id);

    setMemberForm({
      full_name: member.full_name || "",
      phone: member.phone || "",
      email: member.email || "",
      address: member.address || "",
    });

    setMemberMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelMemberForm() {
    setMemberForm(EMPTY_MEMBER);
    setEditingMemberId(null);
    setMemberMessage("");
  }

  // ==========================================
  // AJOUTER OU MODIFIER UN MEMBRE
  // ==========================================

  async function handleMemberSubmit(event) {
    event.preventDefault();

    setMemberSaving(true);
    setMemberMessage("");
    setMembersError("");

    const isEditing = editingMemberId !== null;

    try {
      const url = isEditing
        ? `${API_URL}/api/members/${editingMemberId}`
        : `${API_URL}/api/members`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(memberForm),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Impossible d'enregistrer le membre.");
      }

      setMemberMessage(
        isEditing
          ? "Membre modifié avec succès !"
          : "Membre ajouté avec succès !"
      );

      setMemberForm(EMPTY_MEMBER);
      setEditingMemberId(null);

      await loadMembers(token);
    } catch (err) {
      console.error("Erreur enregistrement membre :", err);
      setMemberMessage(err.message);
    } finally {
      setMemberSaving(false);
    }
  }

  // ==========================================
  // SUPPRIMER UN MEMBRE
  // ==========================================

  async function handleDeleteMember(id) {
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer ce membre ?"
    );

    if (!confirmed) return;

    setMemberMessage("");
    setMembersError("");

    try {
      const response = await fetch(`${API_URL}/api/members/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Impossible de supprimer le membre.");
      }

      setMemberMessage("Membre supprimé avec succès !");

      if (editingMemberId === id) {
        cancelMemberForm();
      }

      await loadMembers(token);
    } catch (err) {
      console.error("Erreur suppression membre :", err);
      setMemberMessage(err.message);
    }
  }

  // ==========================================
  // GESTION DU FORMULAIRE COTISATION
  // ==========================================

  function handleContributionChange(event) {
    const { name, value } = event.target;

    setContributionForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function startEditContribution(contribution) {
    setEditingContributionId(contribution.id);

    setContributionForm({
      title: contribution.title || "",
      description: contribution.description || "",
      amount: contribution.amount ?? "",
      due_date: contribution.due_date
        ? String(contribution.due_date).slice(0, 10)
        : "",
      status: contribution.status || "draft",
    });

    setContributionMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelContributionForm() {
    setContributionForm(EMPTY_CONTRIBUTION);
    setEditingContributionId(null);
    setContributionMessage("");
  }

  // ==========================================
  // AJOUTER OU MODIFIER UNE COTISATION
  // ==========================================

  async function handleContributionSubmit(event) {
    event.preventDefault();

    setContributionSaving(true);
    setContributionMessage("");
    setContributionsError("");

    const isEditing = editingContributionId !== null;

    try {
      const url = isEditing
        ? `${API_URL}/api/contributions/${editingContributionId}`
        : `${API_URL}/api/contributions`;

      const payload = {
        ...contributionForm,
        amount: Number(contributionForm.amount),
        due_date: contributionForm.due_date || null,
      };

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible d'enregistrer la cotisation."
        );
      }

      setContributionMessage(
        isEditing
          ? "Cotisation modifiée avec succès !"
          : "Cotisation créée avec succès !"
      );

      setContributionForm(EMPTY_CONTRIBUTION);
      setEditingContributionId(null);

      await loadContributions(token);
    } catch (err) {
      console.error("Erreur enregistrement cotisation :", err);
      setContributionMessage(err.message);
    } finally {
      setContributionSaving(false);
    }
  }

  // ==========================================
  // SUPPRIMER UNE COTISATION
  // ==========================================

  async function handleDeleteContribution(id) {
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer cette cotisation ?"
    );

    if (!confirmed) return;

    setContributionMessage("");
    setContributionsError("");

    try {
      const response = await fetch(`${API_URL}/api/contributions/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible de supprimer la cotisation."
        );
      }

      setContributionMessage("Cotisation supprimée avec succès !");

      if (editingContributionId === id) {
        cancelContributionForm();
      }

      await loadContributions(token);
    } catch (err) {
      console.error("Erreur suppression cotisation :", err);
      setContributionMessage(err.message);
    }
  }

  // ==========================================
  // ENREGISTRER UNE ASSOCIATION
  // ==========================================

  async function handleAssociationSubmit(event) {
    event.preventDefault();

    setAssociationSaving(true);
    setAssociationMessage("");
    setAssociationsError("");

    try {
      const response = await fetch(
        `${API_URL}/api/contribution-members`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            member_id: Number(associationForm.member_id),
            contribution_id: Number(associationForm.contribution_id),
            amount_due: Number(associationForm.amount_due),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible d'enregistrer l'association."
        );
      }

      setAssociationMessage("Association enregistrée avec succès !");
      setAssociationForm(EMPTY_ASSOCIATION);

      await loadAssociations(token);
    } catch (err) {
      console.error("Erreur association :", err);
      setAssociationMessage(err.message);
    } finally {
      setAssociationSaving(false);
    }
  }

  // ==========================================
  // ENREGISTRER UN PAIEMENT
  // ==========================================

  async function handlePaymentSubmit(event) {
    event.preventDefault();

    setPaymentSaving(true);
    setPaymentMessage("");
    setPaymentsError("");

    try {
      const response = await fetch(`${API_URL}/api/payments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          contribution_member_id: Number(
            paymentForm.contribution_member_id
          ),
          amount: Number(paymentForm.amount),
          payment_method: paymentForm.payment_method,
          reference: paymentForm.reference.trim() || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible d'enregistrer le paiement."
        );
      }

      setPaymentMessageType("success");
      setPaymentMessage(
        data.message ||
          "Paiement enregistré avec succès, en attente de confirmation."
      );

      setPaymentForm(EMPTY_PAYMENT);

      await Promise.all([
        loadPayments(token),
        loadAssociations(token),
      ]);
    } catch (err) {
      console.error("Erreur paiement :", err);
      setPaymentMessageType("error");
      setPaymentMessage(err.message);
    } finally {
      setPaymentSaving(false);
    }
  }

  // ==========================================
  // CONFIRMER OU ANNULER UN PAIEMENT
  // ==========================================

  async function updatePaymentStatus(paymentId, status) {
    const action = status === "confirmed" ? "confirmer" : "annuler";

    const confirmed = window.confirm(
      `Voulez-vous vraiment ${action} ce paiement ?`
    );

    if (!confirmed) return;

    setPaymentMessage("");
    setPaymentsError("");

    try {
      const response = await fetch(
        `${API_URL}/api/payments/${paymentId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible de modifier le paiement."
        );
      }

      setPaymentMessageType("success");
      setPaymentMessage(
        data.message ||
          (status === "confirmed"
            ? "Paiement confirmé avec succès !"
            : "Paiement annulé avec succès !")
      );

      await Promise.all([
        loadPayments(token),
        loadAssociations(token),
      ]);
    } catch (err) {
      console.error("Erreur modification paiement :", err);
      setPaymentMessageType("error");
      setPaymentMessage(err.message);
    }
  }

  // ==========================================
  // PAGE DE CONNEXION
  // ==========================================

  if (!token) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={handleLogin}>
          <h1>KÉWÉRÉ</h1>

          <p className="login-subtitle">Gestion associative</p>

          <h2>Connexion administrateur</h2>

          <p className="login-description">
            Connectez-vous pour accéder à votre espace de gestion.
          </p>

          {error && <div className="error-message">{error}</div>}

          <label htmlFor="email">Adresse email</label>

          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Votre adresse email"
            required
          />

          <label htmlFor="password">Mot de passe</label>

          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Votre mot de passe"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>
      </div>
    );
  }

  // ==========================================
  // INTERFACE PRINCIPALE
  // ==========================================

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>KÉWÉRÉ</h2>

        <p className="subtitle">Gestion associative</p>

        <nav>
          <a
            href="#dashboard"
            className={activePage === "dashboard" ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              setActivePage("dashboard");
            }}
          >
            Tableau de bord
          </a>

          <a
            href="#members"
            className={activePage === "members" ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              setActivePage("members");
            }}
          >
            Membres
          </a>

          <a
            href="#contributions"
            className={activePage === "contributions" ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              setActivePage("contributions");
            }}
          >
            Cotisations
          </a>

          <a
            href="#associations"
            className={activePage === "associations" ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              setActivePage("associations");
            }}
          >
            Associations
          </a>

          <a
            href="#payments"
            className={activePage === "payments" ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              setActivePage("payments");
            }}
          >
            Paiements
          </a>

          <a
            href="#settings"
            className={activePage === "settings" ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              setActivePage("settings");
            }}
          >
            Paramètres
          </a>
        </nav>

        <div className="admin">
          <strong>{admin?.full_name || "Administrateur"}</strong>

          <span>Gestion de l'association</span>

          <button className="logout-button" onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="content">
        {/* ======================================
            TABLEAU DE BORD
        ====================================== */}

        {activePage === "dashboard" && (
          <>
            <header>
              <div>
                <h1>Tableau de bord</h1>
                <p>Bienvenue sur votre espace de gestion KÉWÉRÉ.</p>
              </div>

              <span className="admin-label">Administrateur</span>
            </header>

            <section className="stats">
              <div className="stat-card">
                <span>Total des membres</span>

                <h2>
                  {membersLoading
                    ? "..."
                    : membersError
                      ? "Erreur"
                      : membersCount ?? "—"}
                </h2>

                <p>{membersError || "Membres enregistrés"}</p>

                <button
                  className="refresh-button"
                  disabled={membersLoading}
                  onClick={() => loadMembers(token)}
                >
                  {membersLoading ? "Chargement..." : "Actualiser"}
                </button>
              </div>

              <div className="stat-card">
                <span>Total des cotisations</span>

                <h2>
                  {contributionsLoading
                    ? "..."
                    : contributionsError
                      ? "Erreur"
                      : contributionsCount ?? "—"}
                </h2>

                <p>{contributionsError || "Cotisations enregistrées"}</p>

                <button
                  className="refresh-button"
                  onClick={() => loadContributions(token)}
                  disabled={contributionsLoading}
                >
                  {contributionsLoading ? "Chargement..." : "Actualiser"}
                </button>
              </div>

              <div className="stat-card">
                <span>Total des paiements</span>

                <h2>
                  {paymentsLoading
                    ? "..."
                    : paymentsError
                      ? "Erreur"
                      : paymentsCount ?? "—"}
                </h2>

                <p>{paymentsError || "Paiements enregistrés"}</p>

                <button
                  className="refresh-button"
                  disabled={paymentsLoading}
                  onClick={() => loadPayments(token)}
                >
                  {paymentsLoading ? "Chargement..." : "Actualiser"}
                </button>
              </div>

              <div className="stat-card">
                <span>Montant restant</span>
                <h2>À connecter</h2>
                <p>Suivi des cotisations</p>
              </div>
            </section>

            <section className="panel">
              <h2>Bienvenue dans KÉWÉRÉ</h2>

              <p>
                Gérez facilement les membres, les cotisations et les paiements
                de votre association depuis un seul espace.
              </p>

              <p className="connection-status">
                <span className="status-dot"></span>
                Connecté au serveur KÉWÉRÉ
              </p>
            </section>
          </>
        )}

        {/* ======================================
            GESTION DES MEMBRES
        ====================================== */}

        {activePage === "members" && (
          <>
            <header>
              <div>
                <h1>Gestion des membres</h1>
                <p>Consultez et gérez les membres de votre association.</p>
              </div>
            </header>

            <section className="panel">
              <h2>
                {editingMemberId !== null
                  ? "Modifier un membre"
                  : "Ajouter un nouveau membre"}
              </h2>

              {memberMessage && (
                <div className="success-message" role="status">
                  {memberMessage}
                </div>
              )}

              <form onSubmit={handleMemberSubmit} className="member-form">
                <div className="form-group">
                  <label htmlFor="full_name">Nom complet *</label>

                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    value={memberForm.full_name}
                    onChange={handleMemberChange}
                    placeholder="Nom et prénom"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="phone">Téléphone</label>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={memberForm.phone}
                    onChange={handleMemberChange}
                    placeholder="Numéro de téléphone"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="member_email">Adresse email</label>

                  <input
                    id="member_email"
                    name="email"
                    type="email"
                    value={memberForm.email}
                    onChange={handleMemberChange}
                    placeholder="Adresse email"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="address">Adresse</label>

                  <input
                    id="address"
                    name="address"
                    type="text"
                    value={memberForm.address}
                    onChange={handleMemberChange}
                    placeholder="Adresse du membre"
                  />
                </div>

                <div className="form-actions">
                  <button type="submit" disabled={memberSaving}>
                    {memberSaving
                      ? "Enregistrement..."
                      : editingMemberId !== null
                        ? "Enregistrer les modifications"
                        : "Ajouter le membre"}
                  </button>

                  {editingMemberId !== null && (
                    <button
                      type="button"
                      className="refresh-button"
                      onClick={cancelMemberForm}
                    >
                      Annuler
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="panel">
              <div className="section-heading">
                <div>
                  <h2>Liste des membres</h2>
                  <p>
                    {membersCount ?? members.length} membre(s) enregistré(s)
                  </p>
                </div>

                <button
                  className="refresh-button"
                  onClick={() => loadMembers(token)}
                  disabled={membersLoading}
                >
                  {membersLoading ? "Chargement..." : "Actualiser"}
                </button>
              </div>

              {membersError && (
                <div className="error-message">{membersError}</div>
              )}

              {membersLoading ? (
                <p>Chargement des membres...</p>
              ) : members.length === 0 ? (
                <p>Aucun membre enregistré pour le moment.</p>
              ) : (
                <div className="table-container">
                  <table className="members-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Nom complet</th>
                        <th>Téléphone</th>
                        <th>Email</th>
                        <th>Adresse</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {members.map((member) => (
                        <tr key={member.id}>
                          <td>{member.id}</td>
                          <td>{member.full_name}</td>
                          <td>{member.phone || "Non renseigné"}</td>
                          <td>{member.email || "Non renseigné"}</td>
                          <td>{member.address || "Non renseignée"}</td>

                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="edit-button"
                                onClick={() => startEditMember(member)}
                              >
                                Modifier
                              </button>

                              <button
                                type="button"
                                className="delete-button"
                                onClick={() => handleDeleteMember(member.id)}
                              >
                                Supprimer
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* ======================================
            GESTION DES COTISATIONS
        ====================================== */}

        {activePage === "contributions" && (
          <>
            <header>
              <div>
                <h1>Gestion des cotisations</h1>
                <p>
                  Créez et gérez les cotisations de votre association.
                </p>
              </div>
            </header>

            <section className="panel">
              <h2>
                {editingContributionId !== null
                  ? "Modifier une cotisation"
                  : "Créer une nouvelle cotisation"}
              </h2>

              {contributionMessage && (
                <div className="success-message" role="status">
                  {contributionMessage}
                </div>
              )}

              <form
                onSubmit={handleContributionSubmit}
                className="member-form"
              >
                <div className="form-group">
                  <label htmlFor="contribution_title">
                    Titre de la cotisation *
                  </label>

                  <input
                    id="contribution_title"
                    name="title"
                    type="text"
                    value={contributionForm.title}
                    onChange={handleContributionChange}
                    placeholder="Exemple : Cotisation annuelle"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contribution_amount">
                    Montant demandé *
                  </label>

                  <input
                    id="contribution_amount"
                    name="amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={contributionForm.amount}
                    onChange={handleContributionChange}
                    placeholder="Exemple : 5000"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="due_date">Date limite</label>

                  <input
                    id="due_date"
                    name="due_date"
                    type="date"
                    value={contributionForm.due_date}
                    onChange={handleContributionChange}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contribution_status">Statut</label>

                  <select
                    id="contribution_status"
                    name="status"
                    value={contributionForm.status}
                    onChange={handleContributionChange}
                  >
                    <option value="draft">Brouillon</option>
                    <option value="active">Active</option>
                    <option value="closed">Clôturée</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="contribution_description">
                    Description
                  </label>

                  <textarea
                    id="contribution_description"
                    name="description"
                    rows="3"
                    value={contributionForm.description}
                    onChange={handleContributionChange}
                    placeholder="Description de la cotisation"
                  />
                </div>

                <div className="form-actions">
                  <button type="submit" disabled={contributionSaving}>
                    {contributionSaving
                      ? "Enregistrement..."
                      : editingContributionId !== null
                        ? "Enregistrer les modifications"
                        : "Créer la cotisation"}
                  </button>

                  {editingContributionId !== null && (
                    <button
                      type="button"
                      className="refresh-button"
                      onClick={cancelContributionForm}
                    >
                      Annuler
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="panel">
              <div className="section-heading">
                <div>
                  <h2>Liste des cotisations</h2>
                  <p>
                    {contributionsCount ?? contributions.length} cotisation(s)
                    enregistrée(s)
                  </p>
                </div>

                <button
                  className="refresh-button"
                  onClick={() => loadContributions(token)}
                  disabled={contributionsLoading}
                >
                  {contributionsLoading ? "Chargement..." : "Actualiser"}
                </button>
              </div>

              {contributionsError && (
                <div className="error-message">{contributionsError}</div>
              )}

              {contributionsLoading ? (
                <p>Chargement des cotisations...</p>
              ) : contributions.length === 0 ? (
                <p>Aucune cotisation enregistrée pour le moment.</p>
              ) : (
                <div className="table-container">
                  <table className="members-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Titre</th>
                        <th>Montant</th>
                        <th>Date limite</th>
                        <th>Statut</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {contributions.map((contribution) => (
                        <tr key={contribution.id}>
                          <td>{contribution.id}</td>
                          <td>{contribution.title}</td>
                          <td>{formatMoney(contribution.amount)}</td>
                          <td>
                            {contribution.due_date
                              ? new Date(
                                  `${String(contribution.due_date).slice(0, 10)}T00:00:00`
                                ).toLocaleDateString("fr-FR")
                              : "Non définie"}
                          </td>
                          <td>
                            {contribution.status === "draft"
                              ? "Brouillon"
                              : contribution.status === "active"
                                ? "Active"
                                : contribution.status === "closed"
                                  ? "Clôturée"
                                  : contribution.status}
                          </td>

                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="edit-button"
                                onClick={() =>
                                  startEditContribution(contribution)
                                }
                              >
                                Modifier
                              </button>

                              <button
                                type="button"
                                className="delete-button"
                                onClick={() =>
                                  handleDeleteContribution(contribution.id)
                                }
                              >
                                Supprimer
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* ======================================
            GESTION DES ASSOCIATIONS
        ====================================== */}

        {activePage === "associations" && (
          <>
            <header>
              <div>
                <h1>Gestion des associations</h1>
                <p>
                  Reliez les membres aux cotisations et définissez les montants
                  dus.
                </p>
              </div>
            </header>

            <section className="panel">
              <h2>Associer un membre à une cotisation</h2>

              {associationMessage && (
                <div className="success-message" role="status">
                  {associationMessage}
                </div>
              )}

              <form
                onSubmit={handleAssociationSubmit}
                className="member-form"
              >
                <div className="form-group">
                  <label htmlFor="association_member">Membre *</label>

                  <select
                    id="association_member"
                    value={associationForm.member_id}
                    onChange={(event) =>
                      setAssociationForm((previous) => ({
                        ...previous,
                        member_id: event.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Sélectionner un membre</option>

                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="association_contribution">
                    Cotisation *
                  </label>

                  <select
                    id="association_contribution"
                    value={associationForm.contribution_id}
                    onChange={(event) =>
                      setAssociationForm((previous) => ({
                        ...previous,
                        contribution_id: event.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Sélectionner une cotisation</option>

                    {contributions.map((contribution) => (
                      <option key={contribution.id} value={contribution.id}>
                        {contribution.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="association_amount">
                    Montant dû (FCFA) *
                  </label>

                  <input
                    id="association_amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={associationForm.amount_due}
                    onChange={(event) =>
                      setAssociationForm((previous) => ({
                        ...previous,
                        amount_due: event.target.value,
                      }))
                    }
                    placeholder="Exemple : 5000"
                    required
                  />
                </div>

                <div className="form-actions">
                  <button
                    type="submit"
                    disabled={
                      associationSaving ||
                      members.length === 0 ||
                      contributions.length === 0
                    }
                  >
                    {associationSaving
                      ? "Enregistrement..."
                      : "Enregistrer l'association"}
                  </button>
                </div>
              </form>

              {members.length === 0 && (
                <p>Aucun membre disponible. Ajoutez d'abord un membre.</p>
              )}

              {contributions.length === 0 && (
                <p>
                  Aucune cotisation disponible. Créez d'abord une cotisation.
                </p>
              )}
            </section>

            <section className="panel">
              <div className="section-heading">
                <div>
                  <h2>Liste des associations</h2>
                  <p>
                    {associations.length} association(s) enregistrée(s)
                  </p>
                </div>

                <button
                  className="refresh-button"
                  onClick={() => loadAssociations(token)}
                  disabled={associationsLoading}
                >
                  {associationsLoading ? "Chargement..." : "Actualiser"}
                </button>
              </div>

              {associationsError && (
                <div className="error-message">{associationsError}</div>
              )}

              {associationsLoading ? (
                <p>Chargement des associations...</p>
              ) : associations.length === 0 ? (
                <p>Aucune association enregistrée pour le moment.</p>
              ) : (
                <div className="table-container">
                  <table className="members-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Membre</th>
                        <th>Cotisation</th>
                        <th>Montant dû</th>
                        <th>Statut</th>
                      </tr>
                    </thead>

                    <tbody>
                      {associations.map((association) => (
                        <tr key={association.id}>
                          <td>{association.id}</td>
                          <td>{association.member_name}</td>
                          <td>{association.contribution_title}</td>
                          <td>{formatMoney(association.amount_due)}</td>
                          <td>
                            {association.status === "pending"
                              ? "Non payé"
                              : association.status === "partial"
                                ? "Partiellement payé"
                                : association.status === "paid"
                                  ? "Payé"
                                  : association.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* ======================================
            GESTION DES PAIEMENTS
        ====================================== */}

        {activePage === "payments" && (
          <>
            <header>
              <div>
                <h1>Gestion des paiements</h1>
                <p>
                  Enregistrez les règlements et suivez les paiements des membres.
                </p>
              </div>
            </header>

            <section className="panel">
              <h2>Enregistrer un nouveau paiement</h2>

              {paymentMessage && (
                <div
                  className={
                    paymentMessageType === "success"
                      ? "success-message"
                      : "error-message"
                  }
                  role="status"
                >
                  {paymentMessage}
                </div>
              )}

              <form onSubmit={handlePaymentSubmit} className="member-form">
                <div className="form-group">
                  <label htmlFor="payment_association">
                    Membre et cotisation *
                  </label>

                  <select
                    id="payment_association"
                    value={paymentForm.contribution_member_id}
                    onChange={(event) =>
                      setPaymentForm((previous) => ({
                        ...previous,
                        contribution_member_id: event.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Sélectionner une association</option>

                    {associations.map((association) => (
                      <option key={association.id} value={association.id}>
                        {association.member_name} —{" "}
                        {association.contribution_title} (
                        {formatMoney(association.amount_due)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="payment_amount">
                    Montant payé (FCFA) *
                  </label>

                  <input
                    id="payment_amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={paymentForm.amount}
                    onChange={(event) =>
                      setPaymentForm((previous) => ({
                        ...previous,
                        amount: event.target.value,
                      }))
                    }
                    placeholder="Exemple : 1000"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="payment_method">
                    Moyen de paiement *
                  </label>

                  <select
                    id="payment_method"
                    value={paymentForm.payment_method}
                    onChange={(event) =>
                      setPaymentForm((previous) => ({
                        ...previous,
                        payment_method: event.target.value,
                      }))
                    }
                    required
                  >
                    <option value="cash">Espèces</option>
                    <option value="wave">Wave</option>
                    <option value="orange_money">Orange Money</option>
                    <option value="bank_transfer">Virement bancaire</option>
                    <option value="other">Autre</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="payment_reference">
                    Référence (facultatif)
                  </label>

                  <input
                    id="payment_reference"
                    type="text"
                    value={paymentForm.reference}
                    onChange={(event) =>
                      setPaymentForm((previous) => ({
                        ...previous,
                        reference: event.target.value,
                      }))
                    }
                    placeholder="Exemple : REF-001"
                  />
                </div>

                <div className="form-actions">
                  <button
                    type="submit"
                    disabled={paymentSaving || associations.length === 0}
                  >
                    {paymentSaving
                      ? "Enregistrement..."
                      : "Enregistrer le paiement"}
                  </button>
                </div>
              </form>

              {associations.length === 0 && (
                <p>
                  Aucune association disponible. Associez d'abord un membre à
                  une cotisation.
                </p>
              )}
            </section>

            <section className="panel">
              <div className="section-heading">
                <div>
                  <h2>Historique des paiements</h2>
                  <p>
                    {paymentsCount ?? payments.length} paiement(s) enregistré(s)
                  </p>
                </div>

                <button
                  className="refresh-button"
                  onClick={() => loadPayments(token)}
                  disabled={paymentsLoading}
                >
                  {paymentsLoading ? "Chargement..." : "Actualiser"}
                </button>
              </div>

              {paymentsError && (
                <div className="error-message">{paymentsError}</div>
              )}

              {paymentsLoading ? (
                <p>Chargement des paiements...</p>
              ) : payments.length === 0 ? (
                <p>Aucun paiement enregistré pour le moment.</p>
              ) : (
                <div className="table-container">
                  <table className="members-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Membre</th>
                        <th>Cotisation</th>
                        <th>Montant</th>
                        <th>Moyen</th>
                        <th>Statut</th>
                        <th>Référence</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {payments.map((payment) => (
                        <tr key={payment.id}>
                          <td>{payment.id}</td>

                          <td>{payment.member_name || "Non renseigné"}</td>

                          <td>
                            {payment.contribution_title || "Non renseignée"}
                          </td>

                          <td>{formatMoney(payment.amount)}</td>

                          <td>
                            {{
                              cash: "Espèces",
                              wave: "Wave",
                              orange_money: "Orange Money",
                              bank_transfer: "Virement",
                              other: "Autre",
                            }[payment.payment_method] ||
                              payment.payment_method}
                          </td>

                          <td>
                            {payment.status === "pending"
                              ? "En attente"
                              : payment.status === "confirmed"
                                ? "Confirmé"
                                : payment.status === "cancelled"
                                  ? "Annulé"
                                  : payment.status}
                          </td>

                          <td>{payment.reference || "—"}</td>

                          <td>
                            <div className="table-actions">
                              {payment.status === "pending" && (
                                <>
                                  <button
                                    type="button"
                                    className="edit-button"
                                    onClick={() =>
                                      updatePaymentStatus(
                                        payment.id,
                                        "confirmed"
                                      )
                                    }
                                  >
                                    Confirmer
                                  </button>

                                  <button
                                    type="button"
                                    className="delete-button"
                                    onClick={() =>
                                      updatePaymentStatus(
                                        payment.id,
                                        "cancelled"
                                      )
                                    }
                                  >
                                    Annuler
                                  </button>
                                </>
                              )}

                              {payment.status === "confirmed" && "Validé"}

                              {payment.status === "cancelled" && "Annulé"}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* ======================================
            PARAMÈTRES
        ====================================== */}

        {activePage === "settings" && (
          <section className="panel">
            <h1>Paramètres</h1>
            <p>Cette option sera développée dans une prochaine étape.</p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
