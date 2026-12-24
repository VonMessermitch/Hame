# Animaciones de captura

El juego baja al arrancar dos archivos de `movs/`. Si alguno falta, sigue con las animaciones de siempre.

| Archivo | Origen | Licencia | En el repositorio |
|---|---|---|---|
| `movs/capturas_libres.json` | 100STYLE (Mason, Starke y Komura, 2022, doi 10.1145/3522618) y Universal Animation Library 1 y 2 de Quaternius | CC BY 4.0 (adaptado) y CC0 | sí |
| `movs/capturas_privadas.json` | LAFAN1, Ubisoft La Forge | CC BY-NC-ND 4.0: uso personal, no se reparte adaptado ni se usa con fines comerciales | **no**, está en `.gitignore` |

Regenerar: `python3 tools/captura_hornea.py CARPETA_100STYLE UAL1.glb UAL2.glb CARPETA_LAFAN movs` (necesita numpy y scipy). `tools/monigote.py` dibuja láminas de control.

## Para filmar

En el menú, **Animaciones** abre la sala: soldado, arma, espejo y cámara lenta; el nombre de arriba es el que se usa en el guion.

```js
yield* CINE.anima(e, 'cae_atras2');                         // una toma, espera a que termine
yield* CINE.anima(e, 'cae_frente', { espejo: 1, vel: .8 });  // en espejo y más lenta
yield* CINE.camina(e, 'p_abatido', x, z);                   // va hasta un punto con ese andar, brazos incluidos
yield* CINE.serie(e, ['sienta_piso2', ['sentado_piso2', { seg: 8 }], 'alza_piso2']);
hacer(e, 'danza2', { libre: 1 });                            // suelta la toma y sigue; dejaToma(e) la corta
e.paso = 'p_orgulloso';                                      // cambia el andar de ese soldado en el juego
e.miraT = otro;                                              // la cabeza busca a otro durante la toma
```

Opciones: `vel`, `espejo`, `bucle`, `seg`, `metros`, `desde` y `hasta` (0 a 1), `funde` (segundos de mezcla), `sigue` (lista), `fin` (función), `arma: 0` (la esconde), `quieto` (no se desplaza), `libre` (no choca con paredes).

## Qué usa el juego solo

- Andar propio por soldado; oficiales con las manos atrás; heridos rengos; bajo fuego, encorvados.
- Explosión que no mata: cae según de dónde vino, y se levanta. Bala corriendo: a veces tropieza.
- Once muertes más, en espejo al azar.
- Guardias sin novedad: se sientan, se estiran o apoyan la rodilla; con alarma se levantan enseguida.

## Cuerpo, peso y repertorio

- 53 huesos: a los anteriores se sumaron un tramo más de columna, uno de cuello y clavículas, movidos por la captura (`src/40_soldados.js`).
- `src/41b_peso.js`: los brazos se apartan del cuerpo y del equipo, el tronco acusa la carga, los caídos se acomodan al terreno y el casco suelto rueda. Corrige solo cerca de la cámara (34 m; 20 m en calidad baja). `PESO.on = 0` lo apaga.
- `src/41c_repertorio.js`: andar, correr y descansar según el rol; cuerpo a tierra, barrida a la cobertura, patadas y esquive de granadas; gestos al hablar.
- `vida(e, 'baranda')` deja a alguien haciendo algo en bucle: `come`, `charla`, `cosecha`, `planta`, `riega`, `arregla`, `abre_baul`, `levanta_mesa`, `telefono`, `brazos_cruzados`… La pollera es rígida: las mujeres no se sientan ni se arrodillan.
- `ponActo(e, 'lee')`: de pie, con un papel entre las manos.

## Lista

**Marchas libres (48):** `a_agachado`, `a_apurado`, `a_neutro`, `a_seguido`, `c_agachado`, `c_apurado`, `c_contento`, `c_enojado`, `c_neutro`, `c_orgulloso`, `c_pesado`, `c_rengo`, `c_seguido`, `c_viejo`, `p_abatido`, `p_agachado`, `p_apurado`, `p_arrastra`, `p_asalto`, `p_baston`, `p_bolsillos`, `p_borracho`, `p_canchero`, `p_contento`, `p_cruzado`, `p_cubierto`, `p_echado_atras`, `p_encorvado`, `p_enojado`, `p_gentio`, `p_hombros`, `p_jarra`, `p_manos_atras`, `p_marcha`, `p_mira_arriba`, `p_neutro`, `p_orgulloso`, `p_oscuridad`, `p_pesado`, `p_piernas_abiertas`, `p_puntillas`, `p_rengo_d`, `p_rengo_i`, `p_seguido`, `p_sigilo`, `p_tieso`, `p_viejo`, `p_zancadas`

**Tomas libres (56):** `abre_baul`, `antorcha`, `arregla`, `baila`, `baranda`, `baranda_llama`, `bloquea`, `brazos_cruzados`, `carga`, `charla`, `come`, `corte_a`, `corte_b`, `corte_c`, `corte_combo`, `cosecha`, `desliza`, `desliza_fin`, `desliza_ini`, `dice_no`, `dice_si`, `empuja`, `farol`, `flota`, `gancho`, `hacha`, `levanta_mesa`, `maneja`, `nada`, `paso_formal`, `pina_cruz`, `pina_jab`, `planta`, `q_abatido`, `q_bolsillos`, `q_borracho`, `q_cruzado`, `q_enojado`, `q_jarra`, `q_manos_atras`, `q_mira_arriba`, `q_neutro`, `q_orgulloso`, `q_viejo`, `riega`, `rueda`, `salta_cae`, `salta_ini`, `se_despierta`, `se_para`, `se_sienta`, `sentado`, `sentado_charla`, `telefono`, `toca`, `trepa`

**Marchas de LAFAN1 (8):** `l_camina`, `l_camina2`, `l_camina3`, `l_corre`, `l_corre2`, `l_pique`, `l_pique2`, `l_trota`

**Tomas de LAFAN1 (101):** `abraza_rodillas`, `acampa`, `agachado_anda`, `agoniza`, `alza_piso`, `alza_piso2`, `alza_piso3`, `alza_rodillas`, `alza_tierra`, `alza_tierra2`, `apoyado_codo`, `apunta_agachado`, `apunta_anda`, `apunta_quieto`, `arrastra`, `arrastra2`, `arrastra3`, `arrodilla`, `arrodilla2`, `cae_atras`, `cae_atras2`, `cae_atras3`, `cae_atras4`, `cae_atras5`, `cae_corriendo`, `cae_corriendo2`, `cae_corriendo3`, `cae_frente`, `cae_frente2`, `cae_frente3`, `cae_frente4`, `cae_frente5`, `cae_girando`, `cae_lado`, `cae_lado2`, `cae_rodando`, `cuerpo_tierra`, `cuerpo_tierra2`, `danza`, `danza2`, `de_espaldas_lento`, `despierta_lento`, `desploma`, `dolor_espalda`, `empuja_corre`, `empuja_fuerte`, `empuja_uno`, `empujado`, `empujado2`, `empujado3`, `empujado4`, `empujado_cae`, `empujado_cae2`, `en_cuclillas`, `equilibrio`, `esgrima`, `esgrima2`, `esquiva`, `estira`, `estocada`, `gatea`, `gatea2`, `golpes_doblado`, `patada`, `patada2`, `pelea1`, `pelea2`, `pelea3`, `pelea4`, `pelea_guardia`, `pozo`, `recostado`, `resbala`, `resbala2`, `rodilla`, `rodillas`, `salta`, `salta2`, `se_acuesta`, `se_acuesta_bca`, `se_alza_bca`, `se_da_vuelta`, `se_incorpora`, `sentado_piso`, `sentado_piso2`, `sentado_piso3`, `sienta_piso`, `sienta_piso2`, `sienta_piso3`, `sienta_silla`, `sin_aire`, `tendido`, `tira_piedra`, `tropieza`, `tropieza2`, `tropieza3`, `tropieza4`, `tropieza5`, `tropieza6`, `voltereta`, `voltereta2`
