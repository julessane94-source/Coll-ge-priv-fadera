import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import cookieParser = require("cookie-parser");
import { AppModule } from "./app.module";

function getAllowedWebOrigins(): Set<string> {
  const configuredOrigins = (process.env.WEB_ORIGIN ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (process.env.NODE_ENV === "production" && configuredOrigins.length === 0) {
    throw new Error(
      "WEB_ORIGIN doit définir au moins une origine web autorisée en production."
    );
  }

  const allowedOrigins = new Set<string>();
  for (const configuredOrigin of configuredOrigins) {
    let parsedOrigin: URL;
    try {
      parsedOrigin = new URL(configuredOrigin);
    } catch {
      throw new Error(`Origine WEB_ORIGIN invalide : ${configuredOrigin}`);
    }

    if (parsedOrigin.protocol !== "https:" && parsedOrigin.protocol !== "http:") {
      throw new Error(`Protocole WEB_ORIGIN non autorisé : ${configuredOrigin}`);
    }
    allowedOrigins.add(parsedOrigin.origin);
  }

  // Localhost is only permitted during local development, never as a production fallback.
  if (process.env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:3000");
    allowedOrigins.add("http://127.0.0.1:3000");
  }

  return allowedOrigins;
}

async function bootstrap() {
  const jwtSecret = process.env.AUTH_JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("AUTH_JWT_SECRET doit être défini avec au moins 32 caractères.");
  }

  const allowedWebOrigins = getAllowedWebOrigins();
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.use(cookieParser());
  app.enableCors({
    origin: (origin, callback) => {
      // Requests without an Origin header (health checks/server-to-server) are not browser CORS requests.
      if (!origin) {
        callback(null, true);
        return;
      }

      let normalizedOrigin: string;
      try {
        normalizedOrigin = new URL(origin).origin;
      } catch {
        callback(null, false);
        return;
      }

      if (allowedWebOrigins.has(normalizedOrigin)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true
  });
  const stateChangingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);
  app.use((request, response, next) => {
    if (!stateChangingMethods.has(request.method)) {
      next();
      return;
    }

    const hasSessionCookie = Boolean(request.cookies?.fode_session);
    const origin = request.get("origin");
    if (!origin) {
      if (hasSessionCookie) {
        response.status(403).json({ error: "Origine requise pour cette action." });
        return;
      }
      next();
      return;
    }

    let normalizedOrigin: string;
    try {
      normalizedOrigin = new URL(origin).origin;
    } catch {
      response.status(403).json({ error: "Origine non autorisée." });
      return;
    }

    if (!allowedWebOrigins.has(normalizedOrigin)) {
      response.status(403).json({ error: "Origine non autorisée." });
      return;
    }
    next();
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

