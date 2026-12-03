-- Solo desarrollo: Prisma Migrate necesita crear una "shadow database" temporal.
-- En producción el usuario de la app NO debe tener permisos globales.
GRANT CREATE, DROP, ALTER, INDEX, REFERENCES, SELECT, INSERT, UPDATE, DELETE ON *.* TO 'pixie'@'%';
FLUSH PRIVILEGES;
