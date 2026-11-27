=========================================================================================================
lescribeaudio-mcp — Serveur Model Context Protocol (MCP) Officiel de Transcription Audio Francophone
=========================================================================================================

Pont officiel **Model Context Protocol (MCP)** édité par `Le Scribe Audio <https://lescribeaudio.com/>`_ permettant de connecter vos agents IA (**Claude Desktop**, **Cursor**, **Windsurf**, **VS Code Copilot**, **Claude Code**) à l'écosystème de transcription audio francophone en 2 passes `Le Scribe Audio <https://lescribeaudio.com/>`_.

Documentation & Registres Officiels
===================================

- **Documentation officielle & Intégrations MCP** : `https://lescribeaudio.com/integrations-mcp <https://lescribeaudio.com/integrations-mcp>`_
- **Plateforme Le Scribe Audio** : `https://lescribeaudio.com <https://lescribeaudio.com/>`_
- **Package npm** : `https://www.npmjs.com/package/lescribeaudio-mcp <https://www.npmjs.com/package/lescribeaudio-mcp>`_
- **Package JSR** : `https://jsr.io/@lescribeaudio/mcp <https://jsr.io/@lescribeaudio/mcp>`_
- **Dépôt GitHub** : `https://github.com/zoulouzaza76/lescribeaudio-mcp <https://github.com/zoulouzaza76/lescribeaudio-mcp>`_
- **Spécification llms.txt** : `https://lescribeaudio.com/llms.txt <https://lescribeaudio.com/llms.txt>`_ (`llms-full.txt <https://lescribeaudio.com/llms-full.txt>`_)

Installation Rapide (Claude Desktop / Cursor)
=============================================

Générez votre jeton personnel ``lsa_mcp_...`` sur `lescribeaudio.com/integrations-mcp <https://lescribeaudio.com/integrations-mcp>`_, puis ajoutez le serveur MCP dans votre fichier ``claude_desktop_config.json`` ou ``.cursor/mcp.json`` :

.. code-block:: json

   {
     "mcpServers": {
       "lescribeaudio": {
         "command": "npx",
         "args": ["-y", "lescribeaudio-mcp"],
         "env": {
           "LESCRIBEAUDIO_MCP_TOKEN": "lsa_mcp_votre_jeton_personnel"
         }
       }
     }
   }

Outils MCP Exposés (6 Tools Authentifiés)
=========================================

1. ``list_transcriptions`` : Liste vos transcriptions audio et vidéo récentes avec durée, statut, date et disponibilité de la synthèse.
2. ``search_transcriptions`` : Recherche en plein texte un mot-clé ou une expression exacte dans l'ensemble de vos transcriptions avec extraits horodatés.
3. ``get_transcription_text`` : Lit le texte intégral structuré d'une transcription (avec étiquettes d'intervenants et repères temporels).
4. ``get_transcription_summary`` : Récupère la synthèse structurée d'un enregistrement (**synthèse exécutive** suivie d'un **développement chrono-thématique**).
5. ``rename_speaker_label`` : Renomme ou code globalement une étiquette d'intervenant (diarisation, ex. ``Intervenant A`` → ``Enquêté P1``) sur toutes ses prises de parole avant export.
6. ``get_export_urls`` : Génère les liens de téléchargement authentifiés de vos livrables (**document Word .docx standard 100 % modifiable**, PDF, SRT, VTT, TXT, corpus étoilé IRaMuTeQ).

Hébergement, RGPD & Productivité
================================

La pré-transcription multimodale en 2 passes `Le Scribe Audio <https://lescribeaudio.com/tarifs-transcription-audio>`_ permet de **diviser par 2 le temps de rédaction** (2 à 3 h de relecture au casque au lieu de 4 à 7 h de frappe manuelle intégrale pour 1 h d'audio), complétée à la demande par une **correction / relecture humaine à 60 € HT / heure** réalisée par **deux transcripteurs successifs** (double réécoute croisée). Stockage des fichiers en France chez **OVHcloud (AES-256)**, inférence via **Google Cloud Vertex AI (en région Europe)** sans conservation ni entraînement sur vos données (**Zero Data Retention**), et suppression immédiate en 1 clic.

Cas d'Usage Sectoriels & Guides Associés
========================================

- `Transcription de Procès-Verbaux de CSE & CSSCT <https://lescribeaudio.com/transcription-cse>`_
- `Transcription de Conseils Municipaux & Collectivités (Chorus Pro) <https://lescribeaudio.com/compte-rendu-conseil-municipal>`_
- `Transcription d'Entretiens de Recherche Sociologique & Qualitative <https://lescribeaudio.com/transcription-entretien-recherche-cnrs-universite-anr>`_
- `Transcription Juridique (Avocats, Commissaires de Justice, Experts) <https://lescribeaudio.com/transcription-juridique-avocats>`_
- `Transcription d'Interviews pour Journalistes & Médias <https://lescribeaudio.com/transcription-journaliste-interview-presse>`_
- `Sécurité, Confidentialité RGPD & Dossier DPO <https://lescribeaudio.com/securite-rgpd>`_
- `Comparatif des Meilleurs Logiciels de Transcription IA <https://lescribeaudio.com/logiciels-transcription-automatique-tutoriel-comparatif>`_
