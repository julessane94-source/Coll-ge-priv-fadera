import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import cookieParser = require("cookie-parser");
import { AppModule } from "./app.module";

async function bootstrap() {
  const jwtSecret = process.env.AUTH_JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("AUTH_JWT_SECRET doit être défini avec au moins 32 caractères.");
  }

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.use(cookieParser());
  app.enableCors({
    origin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
    credentials: true
  });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true
  }));
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
}
bootstrap();
