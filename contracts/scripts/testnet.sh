#!/usr/bin/env bash
# Despliega Órbita en testnet y reparte pesos de prueba. Solo testnet: el script
# se niega a correr contra otra red.
#
#   scripts/testnet.sh desplegar              los cuatro contratos y el token de prueba
#   scripts/testnet.sh pesos <G...> <pesos>   manda pesos de prueba (la cuenta necesita la línea de confianza)
#   scripts/testnet.sh ciclo                  un círculo de 5 completo, con registro de hashes
#   scripts/testnet.sh estado                 muestra lo desplegado
#
# Las direcciones quedan en despliegues/testnet.json: la app web y el servidor
# las leen de ahí. Las llaves viven en la configuración del CLI de Stellar de tu
# computadora (identidades orbita-admin y orbita-pesos), nunca en el repo.

set -euo pipefail

RED=testnet
ADMIN=orbita-admin       # despliega, autoriza al círculo y recibe la tesorería en testnet
EMISOR=orbita-pesos      # emite el token de prueba
CODIGO=PESOS             # pesos de prueba: no valen nada y solo existen en testnet
DECIMALES=10000000       # 7 decimales, como cualquier activo de Stellar
COMISION_BPS=100         # 1% sobre el turno cobrado
PARTE_FONDO_BPS=2000     # 20% de la comisión al Fondo de Protección
CUOTA_MAXIMA_PESOS=5000  # tope de la cuota semanal

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
SALIDA="$RAIZ/despliegues/testnet.json"
WASM="$RAIZ/target/wasm32v1-none/release"

# testnet a veces tarda y el CLI corta con "submission timeout". Reintenta hasta
# 3 veces; si la transacción sí había entrado, el reintento falla por otra razón
# (por ejemplo YaAporto) y eso sí se reporta.
reintentar() {
  local intento salida
  for intento in 1 2 3; do
    if salida=$("$@" 2>&1); then
      printf '%s\n' "$salida"
      return 0
    fi
    if ! grep -qiE 'timeout|timed out|try again|503|502' <<<"$salida"; then
      printf '%s\n' "$salida" >&2
      return 1
    fi
    echo "  testnet tardó; reintento $intento de 3…" >&2
    sleep 5
  done
  printf '%s\n' "$salida" >&2
  return 1
}

ok() { printf '\033[32m✓\033[0m %s\n' "$*"; }
paso() { printf '\n\033[1m%s\033[0m\n' "$*"; }

identidad() {
  local nombre=$1
  if stellar keys address "$nombre" >/dev/null 2>&1; then
    ok "$nombre ya existe: $(stellar keys address "$nombre")"
  else
    stellar keys generate "$nombre" --network "$RED" --fund
    ok "$nombre creada y fondeada con Friendbot: $(stellar keys address "$nombre")"
  fi
}

desplegar_wasm() {
  local nombre=$1
  shift
  stellar contract deploy --wasm "$WASM/$nombre.wasm" --source-account "$ADMIN" --network "$RED" "$@"
}

desplegar() {
  paso "1. Identidades"
  identidad "$ADMIN"
  identidad "$EMISOR"
  local admin emisor
  admin=$(stellar keys address "$ADMIN")
  emisor=$(stellar keys address "$EMISOR")

  paso "2. Compilar"
  (cd "$RAIZ" && stellar contract build)

  paso "3. Token de prueba $CODIGO"
  local token
  token=$(stellar contract id asset --asset "$CODIGO:$emisor" --network "$RED")
  if stellar contract asset deploy --asset "$CODIGO:$emisor" --source-account "$EMISOR" --network "$RED" >/dev/null 2>&1; then
    ok "token desplegado: $token"
  else
    ok "token ya existía: $token"
  fi

  # La tesorería es la cuenta del admin: sin línea de confianza al token, el
  # primer cobro falla al mandarle su parte de la comisión (error #13 del token).
  stellar tx new change-trust --source-account "$ADMIN" --network "$RED" --line "$CODIGO:$emisor" >/dev/null 2>&1 || true
  ok "la tesorería acepta $CODIGO"

  paso "4. Contratos"
  local rep gar fon circ
  rep=$(desplegar_wasm reputacion -- --admin "$admin")
  ok "reputacion: $rep"
  gar=$(desplegar_wasm garantia -- --admin "$admin")
  ok "garantia:   $gar"
  fon=$(desplegar_wasm fondo -- --admin "$admin")
  ok "fondo:      $fon"
  circ=$(desplegar_wasm circulo -- \
    --admin "$admin" --reputacion "$rep" --garantia "$gar" --fondo "$fon" \
    --tesoreria "$admin" --comision_bps "$COMISION_BPS" --parte_fondo_bps "$PARTE_FONDO_BPS" \
    --cuota_maxima "$((CUOTA_MAXIMA_PESOS * DECIMALES))")
  ok "circulo:    $circ"

  paso "5. Autorizar al círculo (una sola vez por contrato)"
  stellar contract invoke --id "$rep" --source-account "$ADMIN" --network "$RED" -- autorizar_escritor --escritor "$circ" >/dev/null
  ok "reputacion → circulo"
  stellar contract invoke --id "$gar" --source-account "$ADMIN" --network "$RED" -- autorizar_operador --operador "$circ" >/dev/null
  ok "garantia → circulo"
  stellar contract invoke --id "$fon" --source-account "$ADMIN" --network "$RED" -- autorizar_cubridor --cubridor "$circ" >/dev/null
  ok "fondo → circulo"

  paso "6. Guardar direcciones"
  mkdir -p "$(dirname "$SALIDA")"
  cat >"$SALIDA" <<JSON
{
  "red": "$RED",
  "desplegadoEn": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "token": {
    "codigo": "$CODIGO",
    "emisor": "$emisor",
    "contrato": "$token",
    "decimales": 7
  },
  "contratos": {
    "circulo": "$circ",
    "garantia": "$gar",
    "reputacion": "$rep",
    "fondo": "$fon"
  },
  "admin": "$admin",
  "comisionBps": $COMISION_BPS,
  "parteFondoBps": $PARTE_FONDO_BPS,
  "cuotaMaximaPesos": $CUOTA_MAXIMA_PESOS
}
JSON
  ok "$SALIDA"
  echo
  echo "Círculo en Stellar Expert: https://stellar.expert/explorer/testnet/contract/$circ"
}

pesos() {
  local destino=${1:?Falta la dirección G... de destino}
  local cantidad=${2:?Falta cuántos pesos}
  local emisor
  emisor=$(stellar keys address "$EMISOR")
  reintentar stellar tx new payment --source-account "$EMISOR" --network "$RED" \
    --destination "$destino" --asset "$CODIGO:$emisor" --amount "$((cantidad * DECIMALES))" >/dev/null
  ok "$cantidad $CODIGO → $destino"
}

ciclo() {
  # Un círculo de 5 con cuota de 600 pesos de principio a fin: 25 aportes,
  # 5 cobros y 5 cierres. Las semanas no se esperan porque el cobro solo pide
  # que todos hayan aportado. Deja un registro con los hashes para la evidencia.
  local circ token emisor registro cuota=600
  circ=$(jq -r .contratos.circulo "$SALIDA")
  token=$(jq -r .token.contrato "$SALIDA")
  emisor=$(jq -r .token.emisor "$SALIDA")
  registro="$RAIZ/despliegues/ciclo-testnet-$(date -u +%Y%m%d-%H%M%S).log"

  invocar() {
    local quien=$1
    shift
    local salida
    salida=$(reintentar stellar contract invoke --id "$circ" --source-account "$quien" --network "$RED" -- "$@")
    local hash
    hash=$(grep -oE 'tx/[0-9a-f]{64}' <<<"$salida" | head -1 | cut -c4-)
    echo "$1 $quien $hash" >>"$registro"
    grep -vE '^(ℹ️|🌎|✅|🔗)' <<<"$salida" | tail -1
  }

  paso "1. Cinco personas con pesos de prueba"
  local personas=()
  for i in 1 2 3 4 5; do
    local nombre="orbita-prueba-$i"
    identidad "$nombre"
    reintentar stellar tx new change-trust --source-account "$nombre" --network "$RED" --line "$CODIGO:$emisor" >/dev/null 2>&1 || true
    pesos "$(stellar keys address "$nombre")" 10000
    personas+=("$nombre")
  done

  paso "2. Formación"
  local id
  id=$(invocar "${personas[0]}" crear_circulo --organizador "${personas[0]}" --token "$token" \
    --cuota "$((cuota * DECIMALES))" --integrantes 5 --posicion 0)
  ok "círculo $id creado"
  for i in 1 2 3 4; do
    invocar "${personas[$i]}" unirse --circulo_id "$id" --integrante "${personas[$i]}" --posicion "$i" >/dev/null
    ok "${personas[$i]} en la posición $i"
  done

  paso "3. Cinco rondas"
  for ronda in 0 1 2 3 4; do
    for p in "${personas[@]}"; do
      invocar "$p" aportar --circulo_id "$id" --integrante "$p" >/dev/null
    done
    invocar "${personas[0]}" cobrar_turno --circulo_id "$id" >/dev/null
    ok "ronda $ronda: 5 aportes y cobro de ${personas[$ronda]}"
  done

  paso "4. Cierre"
  for p in "${personas[@]}"; do
    invocar "$p" cerrar_integrante --circulo_id "$id" --integrante "$p" >/dev/null
  done
  ok "garantías devueltas"
  echo
  echo "Estado final: $(invocar "${personas[0]}" circulo --circulo_id "$id")"
  echo "Registro con los hashes: $registro"
}

estado() {
  if [[ ! -f "$SALIDA" ]]; then
    echo "Todavía no hay nada desplegado. Corre: scripts/testnet.sh desplegar"
    exit 1
  fi
  cat "$SALIDA"
}

case "${1:-}" in
  desplegar) desplegar ;;
  pesos) shift; pesos "$@" ;;
  ciclo) ciclo ;;
  estado) estado ;;
  *)
    sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'
    exit 1
    ;;
esac
