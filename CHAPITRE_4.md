# CHAPITRE 4 : Réalisation et développement

## 4.1 Introduction
Dans cette partie, nous présentons les étapes techniques qui ont permis de concrétiser le projet **L’Elixir Glow (Elixir Parapharmacie)**. L’objectif est de décrire l’architecture retenue et les technologies utilisées, tout en montrant comment le projet a été développé sous une logique **full-stack** avec **deux interfaces** : une interface **client** et une interface **stock (back-office)**.

## 4.2 Technologies et environnement de développement
La réussite du projet repose sur un ensemble cohérent de technologies modernes.

### 4.2.1 Technologies utilisées

**Frontend (interface client + interface stock)**
- **React (v18)** : construction des pages et gestion de l’état (catalogue, panier, espace admin/back-office).
- **Vite** : outil de build pour un développement rapide.
- **TypeScript** : typage statique pour améliorer la robustesse.
- **Tailwind CSS** : design responsive.
- **shadcn/ui (Radix UI)** : composants UI réutilisables.
- **Recharts** : graphiques et indicateurs côté back-office.
- **sonner** : notifications d’actions (succès/erreur).
- **html5-qrcode** : scan code-barres côté interface stock.

**Backend**
- **Django + Django REST Framework (DRF)** : API REST et logique métier.
- **JWT (SimpleJWT)** : authentification et accès aux fonctionnalités protégées.
- **django-cors-headers** : configuration CORS pour permettre l’accès du frontend à l’API.

**Base de données**
- **SQLite** : base locale utilisée pour le développement et les tests.

### 4.2.2 Outils et bibliothèques
- **Git / GitHub** : versioning.
- **VS Code** : environnement de développement.
- **Django Admin** : administration des modèles côté backend.

## 4.3 Architecture logicielle du système
Le projet suit une approche **client–serveur**.

- **Frontend** : deux interfaces React
  - **Interface client** : boutique/produits, panier, commandes, favoris et chatbot.
  - **Interface stock (back-office)** : gestion du stock, CRUD des produits, suivi des commandes/retours et scan code-barres.

- **Backend (API Django/DRF)** : fournit les endpoints consommés par les deux interfaces et gère la logique métier.

- **Base de données (SQLite)** : stocke les informations partagées (produits, stock, commandes, retours, etc.).

Cette organisation permet de garder une cohérence entre les actions du client et du magasin, puisque les deux interfaces utilisent la même API et les mêmes données.

## 4.4 Étapes de réalisation du projet
1. **Analyse des besoins** : identification des fonctionnalités à développer pour le client et pour le back-office stock.
2. **Conception et modélisation** : préparation de la structure des données et des écrans (diagrammes UML/organisation des modules).
3. **Développement backend** : mise en place des modèles, endpoints DRF et authentification JWT.
4. **Développement frontend** : création des interfaces React (client + stock) et intégration avec l’API.
5. **Intégration et tests** : validation des flux principaux (consultation catalogue, panier/commande côté client, scan + mise à jour stock et suivi côté stock).
6. **Déploiement et maintenance** : correction de bugs et ajustements pour améliorer l’ergonomie et la fiabilité.

## 4.5 Exemple d’exécution d’un processus (côté interface client)

**Scénario : achat d’un produit et consultation de la commande**

**Contexte** : une cliente souhaite acheter un produit sur L’Elixir Glow.

1. **Connexion à l’espace client**
   - La cliente ouvre l’application, saisit ses identifiants et se connecte.
   - Après connexion, l’accès aux fonctionnalités client (panier, commandes, historique) devient disponible.

2. **Accès au catalogue produit**
   - La cliente consulte la boutique, choisit un produit et ouvre sa fiche.
   - Elle vérifie la disponibilité et les informations du produit.

3. **Ajout au panier**
   - La cliente sélectionne la quantité et ajoute le produit au panier.
   - Le panier se met à jour.

4. **Validation de la commande**
   - La cliente vérifie le récapitulatif du panier.
   - Elle confirme la commande.

5. **Consultation de la commande**
   - La commande est visible dans l’espace client (historique) avec son statut.

