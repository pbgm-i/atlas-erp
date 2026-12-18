import { expect, test } from "@playwright/test";
import { login, sidebarLinks } from "./helpers";

/** Phase 1 : connexion avec chaque rôle et navigation selon les droits. */
const ROLES: { email: string; title: string; nav: string[] }[] = [
  { email: "admin@atlas.demo", title: "Bonjour Camille", nav: ["Tableau de bord", "Paramètres"] },
  { email: "dirigeant@atlas.demo", title: "Bonjour Hélène", nav: ["Tableau de bord", "Paramètres"] },
  { email: "commercial@atlas.demo", title: "Bonjour Julien", nav: ["Tableau de bord"] },
  { email: "magasinier@atlas.demo", title: "Bonjour Karim", nav: ["Tableau de bord"] },
  { email: "acheteur@atlas.demo", title: "Bonjour Sophie", nav: ["Tableau de bord"] },
  { email: "comptable@atlas.demo", title: "Bonjour Thomas", nav: ["Tableau de bord", "Paramètres"] },
  { email: "rh@atlas.demo", title: "Bonjour Laura", nav: ["Tableau de bord"] },
  { email: "projets@atlas.demo", title: "Bonjour Nicolas", nav: ["Tableau de bord"] },
];

test.describe("connexion par rôle", () => {
  for (const r of ROLES) {
    test(`${r.email} se connecte et voit ses modules`, async ({ page }) => {
      await login(page, r.email);
      // Le titre dépend de l'heure (Bonjour / Bonsoir) : on vérifie le prénom.
      await expect(page.getByRole("heading", { level: 1 })).toContainText(r.title.split(" ")[1] ?? "");
      await expect(sidebarLinks(page)).toHaveText(r.nav);
    });
  }

  test("un mauvais mot de passe affiche un message qui dit quoi faire", async ({ page }) => {
    await page.goto("/connexion");
    await page.getByLabel("Email").fill("admin@atlas.demo");
    await page.getByLabel("Mot de passe").fill("mauvais");
    await page.getByRole("button", { name: "Se connecter" }).click();
    const alert = page.getByRole("alert").filter({ hasText: "Email ou mot de passe incorrect" });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText("Vérifiez");
  });

  test("une page protégée redirige vers la connexion", async ({ page }) => {
    await page.goto("/parametres");
    await expect(page).toHaveURL(/\/connexion$/);
  });

  test("un commercial n'accède pas à la gestion des utilisateurs", async ({ page }) => {
    await login(page, "commercial@atlas.demo");
    await page.goto("/parametres/utilisateurs");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("pas accessible");
  });
});

test.describe("navigation et socle", () => {
  test("Ctrl+K ouvre la recherche et navigue vers une page", async ({ page }) => {
    await login(page, "admin@atlas.demo");
    await page.keyboard.press("Control+k");
    const input = page.getByPlaceholder("Rechercher une page ou une action…");
    await expect(input).toBeVisible();
    await input.fill("numérotation");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/parametres\/sequences$/);
  });

  test("modifier la fiche société est tracé et apparaît dans l'activité", async ({ page }) => {
    await login(page, "dirigeant@atlas.demo");
    await page.goto("/parametres/societe");
    await page.getByLabel("Ville").fill("Antibes");
    await page.getByLabel("Code postal").fill("06600");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Fiche société enregistrée.")).toBeVisible();
    await page.goto("/tableau-de-bord");
    await expect(page.getByText("Fiche société modifiée").first()).toBeVisible();
    // Le journal d'audit garde l'avant / après.
    await page.goto("/parametres/audit?type=Company");
    await expect(page.getByText("Antibes").first()).toBeVisible();
  });

  test("créer un utilisateur, qui peut ensuite se connecter et est prévenu d'un changement de rôle", async ({
    page,
    browser,
  }) => {
    await login(page, "admin@atlas.demo");
    await page.goto("/parametres/utilisateurs");
    await page.getByRole("button", { name: /Nouvel utilisateur/ }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Nom complet").fill("Marion Test");
    await dialog.getByLabel("Email").fill("marion@atlas.demo");
    await dialog.getByLabel("Mot de passe provisoire").fill("provisoire1");
    // Sans rôle : message d'erreur clair.
    await dialog.getByRole("button", { name: "Créer l'utilisateur" }).click();
    await expect(dialog.getByText("Choisissez au moins un rôle.")).toBeVisible();
    await dialog.getByText("Commercial", { exact: true }).click();
    await dialog.getByRole("button", { name: "Créer l'utilisateur" }).click();
    await expect(page.getByText("Utilisateur créé.")).toBeVisible();
    await expect(page.getByRole("cell", { name: "Marion Test marion@atlas.demo" })).toBeVisible();

    // L'administrateur ajoute un rôle → Marion est notifiée.
    await page.getByRole("button", { name: "Actions pour Marion Test" }).click();
    await page.getByRole("menuitem", { name: "Modifier les rôles" }).click();
    await page.getByRole("dialog").getByText("Comptable", { exact: true }).click();
    await page.getByRole("button", { name: "Enregistrer les rôles" }).click();
    await expect(page.getByText("Rôles mis à jour.")).toBeVisible();

    const ctx = await browser.newContext();
    const marion = await ctx.newPage();
    await login(marion, "marion@atlas.demo", "provisoire1");
    await expect(sidebarLinks(marion)).toHaveText(["Tableau de bord", "Paramètres"]);
    await marion.getByRole("button", { name: /Notifications \(1 non lues\)/ }).click();
    await expect(marion.getByText("Vos rôles ont été modifiés")).toBeVisible();
    await ctx.close();
  });

  test("le mode sombre s'active depuis le menu du profil", async ({ page }) => {
    await login(page, "rh@atlas.demo");
    await page.getByRole("button", { name: /Menu du profil/ }).click();
    await page.getByRole("menuitemradio", { name: "Sombre" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("se déconnecter ramène à la connexion", async ({ page }) => {
    await login(page, "magasinier@atlas.demo");
    await page.getByRole("button", { name: /Menu du profil/ }).click();
    await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL(/\/connexion$/);
    await page.goto("/tableau-de-bord");
    await expect(page).toHaveURL(/\/connexion$/);
  });
});
