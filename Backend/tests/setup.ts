// Entorno de tests: valores falsos, nunca claves reales. JADH siempre simulado.
process.env['NODE_ENV'] = 'test';
process.env['DATABASE_URL'] ??= 'mysql://test:test@localhost:3312/test';
process.env['JADH_MODE'] = 'mock';
process.env['JADH_API_KEY'] = 'jadh_test_dummy';
process.env['UPLOADS_DIR'] = `${process.env['TMPDIR'] ?? '/tmp'}/pixie-tests-uploads`;
