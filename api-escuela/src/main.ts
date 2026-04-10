import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Prefijo global para todas las rutas REST
  app.setGlobalPrefix('api');
  
  // Habilitar CORS para desarrollo: permite solicitudes desde el frontend (web/emulador)
  // En producción restringe los orígenes apropiadamente.
  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });
  const port = process.env.PORT ?? 3000;
  // Forzar escucha en todas las interfaces para que dispositivos en la misma red puedan conectar
  await app.listen(port, '0.0.0.0');
  console.log(`Nest server listening on http://0.0.0.0:${port}`);
}
bootstrap();
