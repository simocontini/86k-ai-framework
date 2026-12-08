# API Note

Le operazioni Note sono definite nel [contratto OpenAPI](../../packages/api-spec/openapi.yaml). Ogni operazione usa una sessione associata al tenant. Gli elenchi hanno una dimensione massima di pagina e un cursore di continuazione opzionale. Le scritture accettano il DTO con il titolo e gli errori usano Problem Details. La funzionalità web usa il client generato dal workspace dei contratti.

Per ruoli e casi di test, vedi la [specifica della funzionalità](../features/notes.it.md).
