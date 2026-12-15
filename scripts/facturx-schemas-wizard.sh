#!/usr/bin/env bash
#
# Wizard: récupérer les schémas officiels Factur-X et l'outil de validation PDF/A.
# Étapes humaines uniquement : téléchargement par email et installation locale.
# Généré par le skill /wizard.

set -euo pipefail

# ──────────────────────────────────────────────────────────────────────────
# Wizard library: do not hand-edit.
# ──────────────────────────────────────────────────────────────────────────

if [[ -t 1 ]] && command -v tput >/dev/null 2>&1 && [[ "$(tput colors 2>/dev/null || echo 0)" -ge 8 ]]; then
  BOLD=$(tput bold || true); DIM=$(tput dim || printf '\033[2m'); RESET=$(tput sgr0 || true)
  BLUE=$(tput setaf 4 || true); GREEN=$(tput setaf 2 || true); YELLOW=$(tput setaf 3 || true)
else
  BOLD=""; DIM=""; RESET=""; BLUE=""; GREEN=""; YELLOW=""
fi

TOTAL_STAGES=0

_STAGE_INDEX=0
ENV_FILE="${ENV_FILE:-.env}"
WRITTEN_ENV=()
WRITTEN_SECRET=()
SKIPPED=()

_clear() {
  [[ -t 1 ]] || return 0
  if command -v tput >/dev/null 2>&1 && tput clear 2>/dev/null; then return 0; fi
  printf '\033[2J\033[3J\033[H'
}

banner() {
  _clear
  printf '\n%s%s  %s%s\n' "$BOLD" "$BLUE" "$1" "$RESET"
  printf '%s  %s stages%s\n\n' "$DIM" "$TOTAL_STAGES" "$RESET"
  printf '%s  Vous pilotez le navigateur ; ce script capture les chemins et les écrit\n' "$DIM"
  printf '  où il faut. Ctrl-C pour arrêter ; relancez plus tard, les valeurs sont conservées.%s\n' "$RESET"
  pause "Prêt à commencer ?"
}

stage() {
  _clear
  _STAGE_INDEX=$((_STAGE_INDEX + 1))
  printf '\n%s%s▸ Étape %s/%s · %s%s\n' \
    "$BOLD" "$BLUE" "$_STAGE_INDEX" "$TOTAL_STAGES" "$1" "$RESET"
}

say()  { printf '  %s\n' "$1"; }
step() { printf '  %s•%s %s\n' "$BLUE" "$RESET" "$1"; }
note() { printf '  %s%s%s\n' "$DIM" "$1" "$RESET"; }
warn() { printf '  %s⚠ %s%s\n' "$YELLOW" "$1" "$RESET"; }

open_url() {
  local url="$1"
  printf '  %s↗ ouverture%s %s\n' "$GREEN" "$RESET" "$url"
  { if   command -v wslview     >/dev/null 2>&1; then wslview "$url"
    elif command -v explorer.exe >/dev/null 2>&1; then explorer.exe "$url"
    elif command -v xdg-open    >/dev/null 2>&1; then xdg-open "$url"
    elif command -v open        >/dev/null 2>&1; then open "$url"
    else false; fi
  } >/dev/null 2>&1 || warn "impossible d'ouvrir le navigateur ; visitez manuellement : $url"
}

pause() {
  printf '  %s%s%s ' "$DIM" "${1:-Appuyez sur Entrée pour continuer}" "$RESET"
  read -r _ || true
}

confirm() {
  local reply=""
  printf '  %s? %s [y/N] ' "$YELLOW" "$1"
  read -r reply || true
  [[ "$reply" =~ ^[Yy] ]]
}

_existing() {
  [[ -f "$ENV_FILE" ]] || return 1
  local line value sq="'\\''"; line=$(grep -E "^${1}=" "$ENV_FILE" | tail -n1) || return 1
  value="${line#*=}"
  if [[ "$value" == \'*\' ]]; then value="${value:1:${#value}-2}"; value="${value//"$sq"/\'}"
  elif [[ "$value" == \"*\" ]]; then
    value="${value:1:${#value}-2}"
    [[ "$value" == *[\\\$\"]* ]] && return 1
  fi
  printf '%s' "$value"
}

ask() {
  local key="$1" prompt="$2" current input s=$'\001' e=$'\002' p rc=0
  current=$(_existing "$key" || true)
  p="  $s$BOLD$e$prompt$s$RESET$e "
  [[ -n "$current" ]] && p+="$s$DIM$e[Entrée garde la valeur actuelle]$s$RESET$e "
  read -e -r -p "$p" input || rc=1
  if (( rc )) && [[ -z "$input" ]]; then return 1; fi
  [[ -z "$input" && -n "$current" ]] && input="$current"
  printf -v "$key" '%s' "$input"
}

ask_secret() {
  local key="$1" prompt="$2" current input rc=0
  current=$(_existing "$key" || true)
  if [[ -n "$current" ]]; then
    printf '  %s%s%s %s[Entrée garde la valeur actuelle]%s ' "$BOLD" "$prompt" "$RESET" "$DIM" "$RESET"
  else
    printf '  %s%s%s ' "$BOLD" "$prompt" "$RESET"
  fi
  read -rs input || rc=1
  printf '\n'
  if (( rc )) && [[ -z "$input" ]]; then return 1; fi
  [[ -z "$input" && -n "$current" ]] && input="$current"
  printf -v "$key" '%s' "$input"
}

write_env() {
  local key="$1" value="$2" tmp sq="'\\''"
  [[ -e "$ENV_FILE" ]] || (umask 077 && : > "$ENV_FILE")
  tmp=$(mktemp)
  grep -vE "^${key}=" "$ENV_FILE" > "$tmp" || true
  printf "%s='%s'\n" "$key" "${value//\'/$sq}" >> "$tmp"
  cat "$tmp" > "$ENV_FILE"
  rm -f "$tmp"
  printf -v "$key" '%s' "$value"
  WRITTEN_ENV+=("$key")
  printf '  %s✓ écrit%s %s → %s\n' "$GREEN" "$RESET" "$key" "$ENV_FILE"
}

set_secret() {
  local name="$1" value="$2"
  if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
    if printf '%s' "$value" | gh secret set "$name" >/dev/null 2>&1; then
      WRITTEN_SECRET+=("$name")
      printf '  %s✓ secret GitHub%s %s\n' "$GREEN" "$RESET" "$name"
      return
    fi
  fi
  SKIPPED+=("secret GitHub $name (à poser avec gh secret set $name)")
  warn "secret $name non posé : gh indisponible"
}

set_var() {
  local name="$1" value="$2"
  if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
    if gh variable set "$name" --body "$value" >/dev/null 2>&1; then
      printf '  %s✓ variable GitHub%s %s\n' "$GREEN" "$RESET" "$name"
      return
    fi
  fi
  SKIPPED+=("variable GitHub $name")
  warn "variable $name non posée : gh indisponible"
}

finish() {
  _clear
  printf '\n%s%s  ✓ Configuration terminée%s\n' "$BOLD" "$GREEN" "$RESET"
  (( ${#WRITTEN_ENV[@]} ))    && note "${#WRITTEN_ENV[@]} valeur(s) écrite(s) dans $ENV_FILE : ${WRITTEN_ENV[*]}"
  (( ${#WRITTEN_SECRET[@]} )) && note "${#WRITTEN_SECRET[@]} secret(s) GitHub : ${WRITTEN_SECRET[*]}"
  if (( ${#SKIPPED[@]} )); then
    printf '\n'; warn "reste à faire à la main :"
    for s in "${SKIPPED[@]}"; do note "  - $s"; done
  fi
  printf '\n'
}

# ──────────────────────────────────────────────────────────────────────────
# STAGES
# ──────────────────────────────────────────────────────────────────────────

run_wizard() {

TOTAL_STAGES=3

banner "Schémas officiels Factur-X et validation PDF/A"

stage "Télécharger le package Factur-X 1.10"
say "Les schémas officiels sont téléchargés par email : l'agent ne peut pas le faire."
open_url "https://fnfe-mpe.org/factur-x/"
step "Sur la page FNFE-MPE, saisissez votre email pour recevoir le lien de téléchargement."
step "Ouvrez le lien, téléchargez le package complet FR/EN/DE correspondant à Factur-X 1.10 / ZUGFeRD 2.6."
step "Décompressez-le, puis indiquez le dossier qui contient les XSD et les Schematron."
ask FACTURX_PACKAGE_DIR "Chemin du dossier décompressé :"
if [[ ! -d "$FACTURX_PACKAGE_DIR" ]]; then
  warn "ce dossier n'existe pas ; le wizard s'arrête ici."
  return 1
fi
write_env FACTURX_PACKAGE_DIR "$FACTURX_PACKAGE_DIR"

stage "Installer les schémas dans le dépôt"
DEST="src/modules/invoicing/emission/schemas"
mkdir -p "$DEST"
find "$FACTURX_PACKAGE_DIR" -type f \( -name '*.xsd' -o -name '*.sch' \) -exec cp {} "$DEST/" \; 2>/dev/null || true
COUNT=$(find "$DEST" -type f \( -name '*.xsd' -o -name '*.sch' \) | wc -l | tr -d ' ')
say "$COUNT fichiers XSD/Schematron copiés dans $DEST"
if [[ "$COUNT" -lt 2 ]]; then
  warn "attendu : au moins le XSD CII et un Schematron EN 16931. Vérifiez le dossier source."
fi
confirm "Les fichiers sont bien présents ?" || warn "vous pourrez relancer cette étape plus tard."

stage "VeraPDF (validation PDF/A)"
open_url "https://software.verapdf.org/"
step "Installez Java si ce n'est pas déjà fait, puis téléchargez et installez VeraPDF."
step "Repérez le chemin de l'exécutable (verapdf ou verapdf.bat)."
ask VERAPDF_PATH "Chemin de l'exécutable VeraPDF :"
if [[ -n "$VERAPDF_PATH" && -f "$VERAPDF_PATH" ]]; then
  write_env VERAPDF_PATH "$VERAPDF_PATH"
else
  warn "fichier introuvable ; VERAPDF_PATH n'a pas été écrit."
fi
say "Ensuite : brancher les schémas et VeraPDF dans modules/invoicing/emission/validate.ts,"
say "puis relancer pnpm check et pnpm qa:browser."

finish
}

run_wizard "$@"; exit
