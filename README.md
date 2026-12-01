# Cash Point Management — V1 du cahier V4

Un appareil Android par point, éventuellement plusieurs SIM. L’application tient le registre : elle ne déclenche aucune opération auprès d’un opérateur. L’aperçu s’ouvre sur une démonstration isolée, sans données clients.

## Recette rapide de l’aperçu

1. Saisir un dépôt MVola de 50 000 Ar, référence `TEST-001`. En attente, l’opération ne change aucun solde.
2. Dans **Rapprochement SMS → Tester un SMS**, analyser `DEMO MVOLA OUT 50000 MGA REF TEST-001`. Vérifier l’opération confirmée, puis répéter pour vérifier l’absence de doublon comptable.
3. Dans **Opérations**, ouvrir la transaction et faire une contre-écriture motivée. Dans **Rapports**, filtrer par période, opérateur ou agent et exporter. Dans **Clôture**, renseigner tous les soldes comptés et motiver les écarts.

## Couverture du cahier V4

| Sections | Dans le projet | Restant à faire ou à valider |
| --- | --- | --- |
| §5–7 · Rôles, accès et point de service | Connexion par e-mail et mot de passe, création et suspension d’agents par le responsable, droits serveur, journal des connexions, verrouillage Android, nom/zone/téléphone/seuils/catégories/barèmes. L’équipe partage le registre local du point sur le même appareil. | Pas de rôle technique dédié dans l’interface, ni fiche complète avec identifiant, statut, date de création et heure paramétrable de début de journée. Pas de gestion d’autorisations individuelles. Tester expiration, suspension au retour réseau et mécanisme de verrouillage sur Android. |
| §8–9 · Opérateurs, comptes et SIM | Cinq opérateurs, comptes séparés, désactivation, sélection de la souscription remontée par Android. Aucune SIM n’est présumée si Android n’en fournit pas. | Valider l’association réelle, y compris deux SIM d’un même opérateur, permutation des cartes, SIM non identifiée et appareils à restrictions d’arrière-plan. |
| §10–11 et §17–23 · Registre | Dépôts, retraits, ajustements, transferts, dépenses et mouvements de caisse ; commissions et frais distincts ; soldes théoriques, déclarés par SMS et vérifiés ; recherche, contre-écritures, comptage, clôture et réouverture motivée. Catégories de dépenses et pièces PDF/JPEG/PNG locales. | Tester sur Android les justificatifs, le partage et les opérations hors ligne. Pas de confirmation auprès des opérateurs. |
| §12–16 · SMS | Module Kotlin, liste d’expéditeurs autorisés, reconstitution multipartie, file locale, déduplication, fenêtre configurable, journal et vérification manuelle motivée. Moteur déterministe et préférences d’automatisation par opérateur et dépôt/retrait. | Aucun format réel certifié ni activé. Obtenir des exemples réels anonymisés MVola, Orange Money, Airtel Money, 2Toi et Speed. Recetter sur appareil les succès, échecs, remboursements, doublons, formats ambigus et réception en arrière-plan. Les remboursements restent traités par vérification et contre-écriture manuelles ; pas de gestion technique des versions depuis l’interface. |
| §24–26 · Tableau de bord, rapports et alertes | Filtres temporels, rapports par opérateur/compte/agent, commissions, dépenses, soldes et opérations à vérifier. Exports avec accès responsable ; alertes visuelles dans l’application. | PDF natif à valider. Les notifications système Android et un réglage par type d’alerte ne sont pas implémentés. |
| §27–32 · Stockage et synchronisation | SQLite local ; API Hono/oRPC, Drizzle et Turso ; projection financière versionnée, idempotente, reprise, journal de tentatives, refus des conflits et restauration uniquement sur registre vide. SecureStore pour la session locale. | Pas de fusion automatique, de sauvegarde complète ou de SQLCipher. L’archive exclut corps de SMS, numéros, identifiants SIM, notes, références et pièces jointes. Tester hors ligne et vérifier la protection des données avant le pilote. |
| §33–38 · Validation et distribution | Tests unitaires du registre, intégration API sur base temporaire et parcours de l’aperçu navigateur. Le module est détecté par l’autolinking Expo. | Kotlin non compilé dans cet environnement. Aucun APK livré, aucun téléphone réel testé. Générer le build de test via **Publier** dans Runable/Expo, vérifier les permissions et la politique de distribution avant diffusion. |

## Maintenance

- `bun run dev:mobile` lance l’aperçu ; `bun run dev` lance le service API ; `bun run db:push` applique le schéma au service configuré.
- `bun run lint`, `bun run typecheck`, `bun test tests`, `bun packages/web/scripts/api-check.ts` et `bun run build` depuis la racine. `bunx expo export --platform web` depuis `packages/mobile` valide le bundle de l’aperçu, pas le module Android.
- L’inscription publique est désactivée. Pour provisionner le premier responsable, fournir `CASH_POINT_INITIAL_PASSWORD` de façon sécurisée dans l’environnement puis exécuter depuis `packages/web` : `bun --env-file=../../.env scripts/provision-user.ts adresse@example.com 'Nom du responsable' manager`. Les agents sont ensuite ajoutés depuis **Paramètres → Équipe du Cash Point**.
- Après restauration, reconfigurer les SIM et les expéditeurs. En cas de conflit, ne pas effacer le registre local ; conserver l’appareil et contacter le support. Les révisions financières ne remplacent pas une sauvegarde intégrale.
