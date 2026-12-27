=========================================================================================================
lescribeaudio-mcp — Serveur Model Context Protocol (MCP) Officiel de Transcription Audio Francophone
=========================================================================================================

Serveur open-source officiel **Model Context Protocol (MCP)** (`Node.js >= 18`, transport ``STDIO``, ``0`` dépendance externe) édité par `Le Scribe Audio <https://lescribeaudio.com/>`_ permettant de connecter vos agents IA (**Claude Desktop**, **Cursor**, **Windsurf**, **VS Code Copilot**, **Claude Code**) à vos outils locaux de traitement de sous-titres/corpus et à l'API de transcription audio francophone en 2 passes `Le Scribe Audio <https://lescribeaudio.com/>`_.

Documentation & Registres Officiels
===================================

- **Documentation officielle & Intégrations MCP** : `https://lescribeaudio.com/integrations-mcp <https://lescribeaudio.com/integrations-mcp>`_
- **Plateforme Le Scribe Audio** : `https://lescribeaudio.com <https://lescribeaudio.com/>`_
- **Package npm** : `https://www.npmjs.com/package/lescribeaudio-mcp <https://www.npmjs.com/package/lescribeaudio-mcp>`_
- **Package JSR** : `https://jsr.io/@lescribeaudio/mcp <https://jsr.io/@lescribeaudio/mcp>`_
- **Dépôt GitHub** : `https://github.com/lescribeaudio/lescribeaudio-mcp <https://github.com/lescribeaudio/lescribeaudio-mcp>`_
- **Spécification llms.txt** : `https://lescribeaudio.com/llms.txt <https://lescribeaudio.com/llms.txt>`_ (`llms-full.txt <https://lescribeaudio.com/llms-full.txt>`_)

Installation Rapide (Claude Desktop / Cursor)
=============================================

Les 3 outils locaux hors-ligne fonctionnent immédiatement sans clé. Pour activer également les 6 outils connectés à votre espace Le Scribe Audio, générez votre jeton personnel ``lsa_mcp_...`` sur `lescribeaudio.com/integrations-mcp <https://lescribeaudio.com/integrations-mcp>`_, puis ajoutez le serveur MCP dans votre fichier ``claude_desktop_config.json`` ou ``.cursor/mcp.json`` :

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

Outils MCP Exposés (9 Tools : 3 Locaux Hors-Ligne + 6 API Authentifiés)
=======================================================================

1. ``clean_subtitles_srt_vtt`` *(local hors-ligne)* : Nettoie localement un fichier ``.SRT`` ou ``.VTT`` (déduplication des sous-titres glissants YouTube, suppression des timecodes, typographie française insécable).
2. ``format_iramuteq_corpus`` *(local hors-ligne)* : Convertit localement une transcription diarisée ou des sous-titres en corpus étoilé UTF-8 compatible **IRaMuTeQ / Alceste / TXM** (zéro astérisque parasite).
3. ``estimate_transcription_workload`` *(local hors-ligne)* : Calcule le volume de mots estimé, le temps de frappe manuelle (4 à 7 h/h), le temps de relecture après IA en 2 passes (2 à 3 h/h) et le budget relecture humaine (60 € HT/h).
4. ``list_transcriptions`` *(API)* : Liste vos transcriptions audio et vidéo récentes avec durée, statut, date et disponibilité de la synthèse.
5. ``search_transcriptions`` *(API)* : Recherche en plein texte un mot-clé ou une expression exacte dans l'ensemble de vos transcriptions avec extraits horodatés.
6. ``get_transcription_text`` *(API)* : Lit le texte intégral structuré d'une transcription (avec étiquettes d'intervenants et repères temporels).
7. ``get_transcription_summary`` *(API)* : Récupère la synthèse structurée d'un enregistrement (**synthèse exécutive** suivie d'un **développement chrono-thématique**).
8. ``rename_speaker_label`` *(API)* : Renomme ou code globalement une étiquette d'intervenant (diarisation, ex. ``Intervenant A`` → ``Enquêté P1``) sur toutes ses prises de parole avant export.
9. ``get_export_urls`` *(API)* : Génère les liens de téléchargement authentifiés de vos livrables (**document Word .docx standard 100 % modifiable**, PDF, SRT, VTT, TXT, corpus étoilé IRaMuTeQ).

Hébergement, RGPD & Productivité
================================

La pré-transcription multimodale en 2 passes `Le Scribe Audio <https://lescribeaudio.com/tarifs-transcription-audio>`_ permet de **diviser par 2 le temps de rédaction** (2 à 3 h de relecture au casque au lieu de 4 à 7 h de frappe manuelle intégrale pour 1 h d'audio), complétée à la demande par une **correction / relecture humaine à 60 € HT / heure** réalisée par **deux transcripteurs successifs** (double réécoute croisée). Stockage des fichiers en France chez **OVHcloud (AES-256)**, inférence sans conservation ni entraînement via **Google Cloud Vertex AI** (**Zero Data Retention**) ou **option 100 % Souverain France / UE** (**Mistral AI + OVHcloud**, hors Cloud Act), et suppression immédiate en 1 clic.

Cas d'Usage Sectoriels & Guides Associés
========================================

- `Transcription de Procès-Verbaux de CSE & CSSCT <https://lescribeaudio.com/transcription-cse>`_
- `Transcription de Conseils Municipaux & Collectivités (Chorus Pro) <https://lescribeaudio.com/compte-rendu-conseil-municipal>`_
- `Transcription d'Entretiens de Recherche Sociologique & Qualitative <https://lescribeaudio.com/transcription-entretien-recherche-cnrs-universite-anr>`_
- `Transcription Juridique (Avocats, Commissaires de Justice, Experts) <https://lescribeaudio.com/transcription-juridique-avocats>`_
- `Transcription d'Interviews pour Journalistes & Médias <https://lescribeaudio.com/transcription-journaliste-interview-presse>`_
- `Sécurité, Confidentialité RGPD & Dossier DPO <https://lescribeaudio.com/securite-rgpd>`_
- `Comparatif des Meilleurs Logiciels de Transcription IA <https://lescribeaudio.com/logiciels-transcription-automatique-tutoriel-comparatif>`_
