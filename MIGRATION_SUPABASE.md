# Migration vers Supabase Storage

## Vue d'ensemble

Ce document décrit la migration complète du stockage Base64 vers Supabase Storage pour le projet EphraMed-Academy.

## Objectifs

- ✅ Upload sécurisé vers Supabase Storage
- ✅ URLs publiques pour les fichiers
- ✅ Suppression automatique des fichiers
- ✅ Gestion des erreurs complète
- ✅ Validation des fichiers (taille, type, extension)
- ✅ Support PDF
- ✅ Suppression du stockage Base64

## Architecture

### Package `@ephramed/storage`

**Fichiers créés:**
- `packages/storage/package.json` - Package avec dépendances Supabase
- `packages/storage/tsconfig.json` - Configuration TypeScript
- `packages/storage/src/index.ts` - Point d'entrée
- `packages/storage/src/supabase-storage.ts` - Service complet

### Schéma Prisma

**Modification du modèle `Course`:**
```prisma
model Course {
  id          String   @id @default(cuid())
  title       String
  description String
  pdfUrl      String?      // URL publique Supabase
  pdfPath     String?  @unique  // Path dans Supabase Storage
  createdById String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([pdfPath])
}
```

## Configuration

### 1. Variables d'environnement

Ajouter dans `.env`:

```env
# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_BUCKET_NAME=course-files

# Storage Configuration
STORAGE_MAX_FILE_SIZE_MB=10
STORAGE_ALLOWED_MIME_TYPES=application/pdf
STORAGE_ALLOWED_EXTENSIONS=.pdf
```

### 2. Installation des dépendances

```bash
cd EphraMed-Academy
pnpm install
```

### 3. Migration Prisma

```bash
cd packages/database
pnpm prisma migrate dev --name add-pdf-path-to-course
```

### 4. Initialisation du bucket Supabase

Le bucket est créé automatiquement au démarrage du service, mais vous pouvez aussi le créer manuellement:

```sql
-- Via Supabase Dashboard:
-- 1. Aller dans Storage
-- 2. Créer un bucket nommé "course-files"
-- 3. Configurer comme public
-- 4. Définir la taille max: 10MB
-- 5. Restreindre les types MIME: application/pdf
```

## Utilisation

### Service Supabase Storage

```typescript
import { createStorageService } from "@ephramed/storage";

// Créer le service
const storageService = createStorageService();

// Initialiser le bucket (une fois au démarrage)
await storageService.initializeBucket();

// Upload d'un fichier
const result = await storageService.uploadFile(
  buffer,           // Buffer | Uint8Array
  "document.pdf",   // fileName
  "application/pdf", // contentType
  "courses"         // folder (optionnel)
);

if (result.success) {
  console.log("URL:", result.url);      // URL publique
  console.log("Path:", result.path);    // Path pour suppression
}

// Upload depuis base64 (pour compatibilité)
const result = await storageService.uploadBase64File(
  "data:application/pdf;base64,...",
  "document.pdf",
  "courses"
);

// Suppression d'un fichier
await storageService.deleteFile(path);

// Récupérer l'URL publique
const url = storageService.getPublicUrl(path);

// Créer une URL signée (temporaire)
const signedUrl = await storageService.createSignedUrl(path, 3600);
```

### Course Service

L'endpoint `/upload` a été mis à jour:

```typescript
// Avant (Base64)
const pdfUrl = `data:application/pdf;base64,${pdfData}`;

// Après (Supabase)
const uploadResult = await storageService.uploadFile(
  pdfBuffer,
  pdfFileName,
  "application/pdf",
  "courses"
);

const course = await prisma.course.create({
  data: {
    title,
    description,
    createdById,
    pdfUrl: uploadResult.url,      // URL publique Supabase
    pdfPath: uploadResult.path      // Path pour suppression
  }
});
```

## Suppression automatique

### Option 1: Suppression lors de la suppression du cours

```typescript
app.delete("/courses/:id", async (request, response, next) => {
  try {
    const courseId = request.params.id;
    const course = await prisma.course.findUnique({
      where: { id: courseId }
    });

    if (!course) {
      return response.status(404).json({ message: "Course not found" });
    }

    // Supprimer le fichier PDF de Supabase
    if (course.pdfPath && storageService) {
      await storageService.deleteFile(course.pdfPath);
    }

    // Supprimer le cours de la base de données
    await prisma.course.delete({
      where: { id: courseId }
    });

    return response.json({ message: "Course deleted" });
  } catch (error) {
    return next(error);
  }
});
```

### Option 2: Nettoyage automatique avec cron

```typescript
// Nettoyer les fichiers orphelins (sans cours associé)
async function cleanupOrphanedFiles() {
  const courses = await prisma.course.findMany({
    select: { pdfPath: true }
  });

  const usedPaths = new Set(
    courses.map(c => c.pdfPath).filter(Boolean)
  );

  // Lister tous les fichiers dans Supabase
  const { data: files } = await storageService.client.storage
    .from("course-files")
    .list("courses");

  // Supprimer les fichiers orphelins
  for (const file of files) {
    if (!usedPaths.has(`courses/${file.name}`)) {
      await storageService.deleteFile(`courses/${file.name}`);
    }
  }
}

// Exécuter quotidiennement
setInterval(cleanupOrphanedFiles, 24 * 60 * 60 * 1000);
```

## Sécurité

### Validation des uploads

Le service effectue automatiquement:
1. ✅ Validation de la taille (max 10MB par défaut)
2. ✅ Validation du type MIME
3. ✅ Validation de l'extension
4. ✅ Sanitization du nom de fichier
5. ✅ Génération de nom unique (timestamp + random)

### URLs publiques

- Les fichiers sont uploadés dans un bucket public
- Les URLs sont générées automatiquement par Supabase
- Pas besoin de proxy pour accéder aux fichiers

### Accès restreint (optionnel)

Pour des fichiers privés, utiliser les URLs signées:

```typescript
// Créer une URL signée valide 1 heure
const signedUrl = await storageService.createSignedUrl(path, 3600);
```

## Avantages de Supabase Storage

### Performance
- ✅ CDN global pour accès rapide
- ✅ Compression automatique
- ✅ Cache navigateur

### Fiabilité
- ✅ Stockage redondant
- ✅ Backup automatique
- ✅ SLA 99.9%

### Sécurité
- ✅ Authentification intégrée
- ✅ RLS (Row Level Security)
- ✅ Scan antivirus (optionnel)

### Coût
- ✅ 1GB gratuit
- ✅ 2GB stockage + 20GB bande passante: 0.10€/GB
- ✅ Beaucoup moins cher que Base64 en base de données

## Migration depuis Base64

### Script de migration (optionnel)

```typescript
// scripts/migrate-to-supabase.ts
import { PrismaClient } from "@prisma/client";
import { createStorageService } from "@ephramed/storage";

const prisma = new PrismaClient();
const storageService = createStorageService();

async function migrate() {
  const courses = await prisma.course.findMany({
    where: {
      pdfUrl: {
        contains: "data:application/pdf;base64,"
      }
    }
  });

  for (const course of courses) {
    try {
      // Extraire le base64
      const base64Data = course.pdfUrl.replace("data:application/pdf;base64,", "");
      const buffer = Buffer.from(base64Data, "base64");

      // Upload vers Supabase
      const result = await storageService.uploadFile(
        buffer,
        `course-${course.id}.pdf`,
        "application/pdf",
        "courses"
      );

      if (result.success) {
        // Mettre à jour la base de données
        await prisma.course.update({
          where: { id: course.id },
          data: {
            pdfUrl: result.url,
            pdfPath: result.path
          }
        });

        console.log(`Migrated course ${course.id}`);
      }
    } catch (error) {
      console.error(`Failed to migrate course ${course.id}:`, error);
    }
  }

  await prisma.$disconnect();
}

migrate();
```

Exécuter:
```bash
npx tsx scripts/migrate-to-supabase.ts
```

## Tests

### Test d'upload

```bash
curl -X POST http://localhost:4003/upload \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Course",
    "description": "Test Description",
    "createdById": "user-id",
    "pdfData": "data:application/pdf;base64,...",
    "pdfFileName": "test.pdf"
  }'
```

### Test de suppression

```bash
curl -X DELETE http://localhost:4003/courses/{course-id}
```

## Monitoring

### Logs

Le service loggue toutes les opérations:
- Uploads réussis/échoués
- Suppressions
- Erreurs

```typescript
logger.info("File uploaded successfully", {
  fileName: "document.pdf",
  path: "courses/1234567890-abc123-document.pdf",
  size: 1024000,
  contentType: "application/pdf"
});
```

### Métriques Supabase

Via le dashboard Supabase:
- Nombre de fichiers
- Espace utilisé
- Bande passante
- Erreurs

## Dépannage

### Erreur: "Storage service not available"

Vérifier les variables d'environnement:
```bash
echo $SUPABASE_URL
echo $SUPABASE_SERVICE_ROLE_KEY
```

### Erreur: "Bucket not found"

Créer le bucket manuellement dans Supabase Dashboard.

### Erreur: "File size exceeds maximum"

Vérifier la configuration:
```env
STORAGE_MAX_FILE_SIZE_MB=10
```

Et dans Supabase Dashboard, vérifier la limite du bucket.

## Nettoyage de l'ancien code

### À supprimer après migration

1. **Base64 dans la base de données:**
   ```sql
   -- Optionnel: Supprimer les anciennes URLs base64
   UPDATE "Course" 
   SET pdfUrl = NULL, pdfPath = NULL 
   WHERE pdfUrl LIKE 'data:application/pdf;base64,%';
   ```

2. **Code legacy:**
   - Supprimer le schéma `uploadSchema` avec `pdfData` et `pdfFileName`
   - Supprimer la logique de conversion base64

## Évolutions futures

- [ ] Support d'autres types de fichiers (images, vidéos)
- [ ] Compression automatique des PDFs
- [ ] Génération de thumbnails
- [ ] Versioning des fichiers
- [ ] Métadonnées EXIF
- [ ] Scan antivirus automatique

## Support

Pour toute question, consulter:
- Documentation Supabase: https://supabase.com/docs/guides/storage
- Issues du projet: [lien]

**Dernière mise à jour**: 2026-02-07
**Version**: 1.0.0