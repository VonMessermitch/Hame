# Doctrina de los soldados

La misión 1 **no tiene combate** contra soldados. No se tocó la inteligencia que ya funciona.

## Para las misiones con combate (plan original)
- Patrullas propias, flanqueo, reagrupamiento, memoria de la última posición y cansancio.
- No todos pelean hasta morir: algunos se rinden, se retiran o se quedan con un herido.
- Todo se suma al sistema actual, con interruptor por misión, y las otras campañas quedan igual.
- La compañía de montaña de Arancibia es la primera en usarlo, en la misión 4 (falta el cansancio).

## Hecho en la misión 4
La IA común no cambió. `grupoT` agrega, solo en los grupos que se le pasan: ronda, flanqueo hacia un lado, reagrupe, retirada si caen muchos, rendición y quedarse con un herido. Si el jugador le tira a uno que se rindió, el juego lo registra (`MUN.alRend`). Fuera de esa misión no corre.
