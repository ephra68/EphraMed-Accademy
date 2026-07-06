import cors from "cors";
import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import helmet from "helmet";
import { z } from "zod";
import { prisma } from "@ephramed/database";
import { createHealthResponse, readPort } from "@ephramed/utilities";
import { createStorageService } from "@ephramed/storage";

const app = express();
const port = readPort(process.env.COURSE_SERVICE_PORT, 4003);

// Initialize Supabase Storage service
let storageService;
try {
  storageService = createStorageService();
} catch (error) {
  console.error("Failed to initialize storage service:", error);
}

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("course-service"));
});

const courseSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(2),
  createdById: z.string().min(1),
  pdfUrl: z.string().url().optional()
});

const uploadSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(2),
  createdById: z.string().min(1),
  pdfData: z.string().min(1, "PDF data (base64) is required"),
  pdfFileName: z.string().min(1, "PDF file name is required")
});

function toCourseResponse(course: {
  id: string;
  title: string;
  description: string;
  pdfUrl: string | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...course,
    pdfUrl: course.pdfUrl ?? undefined,
    createdAt: course.createdAt.toISOString(),
    updatedAt: course.updatedAt.toISOString()
  };
}

app.get("/courses", async (_request, response, next) => {
  try {
    const courses = await prisma.course.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: {
          select: {
            id: true,
            email: true,
            role: true
          }
        },
        _count: {
          select: { quizzes: true }
        }
      }
    });

    response.json({
      courses: courses.map((course) => ({
        ...toCourseResponse(course),
        createdBy: course.createdBy,
        quizCount: course._count.quizzes
      }))
    });
  } catch (error) {
    next(error);
  }
});

app.get("/courses/:id", async (request: Request, response, next) => {
  try {
    const courseId = request.params.id as string;
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        createdBy: {
          select: {
            id: true,
            email: true,
            role: true
          }
        },
        quizzes: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            description: true,
            durationSeconds: true,
            level: true,
            createdAt: true
          }
        }
      }
    });

    if (!course) {
      return response.status(404).json({ message: "Course not found" });
    }

    return response.json({
      course: {
        ...toCourseResponse(course),
        createdBy: course.createdBy,
        quizzes: course.quizzes.map((quiz) => ({
          ...quiz,
          createdAt: quiz.createdAt.toISOString()
        }))
      }
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/courses", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = courseSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const course = await prisma.course.create({
      data: parsed.data
    });

    return response.status(201).json({ course: toCourseResponse(course) });
  } catch (error) {
    return next(error);
  }
});

app.post("/upload", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = uploadSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { title, description, createdById, pdfData, pdfFileName } = parsed.data;

    // Vérifier que l'utilisateur existe
    const user = await prisma.user.findUnique({
      where: { id: createdById },
      select: { id: true }
    });

    if (!user) {
      return response.status(404).json({ message: "User not found" });
    }

    // Upload vers Supabase Storage
    if (!storageService) {
      return response.status(500).json({ 
        message: "Storage service not available",
        error: "STORAGE_NOT_INITIALIZED"
      });
    }

    // Convertir le base64 en buffer
    const base64Data = pdfData.replace(/^data:application\/pdf;base64,/, "");
    const pdfBuffer = Buffer.from(base64Data, "base64");

    // Upload vers Supabase
    const uploadResult = await storageService.uploadFile(
      pdfBuffer,
      pdfFileName,
      "application/pdf",
      "courses"
    );

    if (!uploadResult.success) {
      return response.status(500).json({
        message: "Failed to upload PDF",
        error: uploadResult.error
      });
    }

    // Créer le cours avec l'URL Supabase
    const course = await prisma.course.create({
      data: {
        title,
        description,
        createdById,
        pdfUrl: uploadResult.url,
        pdfPath: uploadResult.path
      }
    });

    return response.status(201).json({
      course: toCourseResponse(course),
      message: "Course created with PDF upload to Supabase Storage"
    });
  } catch (error) {
    return next(error);
  }
});

app.put("/courses/:id", async (request: Request, response: Response, next: NextFunction) => {
  const courseId = request.params.id as string;
  const parsed = courseSchema.partial().safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const existingCourse = await prisma.course.findUnique({
      where: { id: courseId }
    });

    if (!existingCourse) {
      return response.status(404).json({ message: "Course not found" });
    }

    const course = await prisma.course.update({
      where: { id: courseId },
      data: parsed.data
    });

    return response.json({ course: toCourseResponse(course) });
  } catch (error) {
    return next(error);
  }
});

app.delete("/courses/:id", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const courseId = request.params.id as string;
    const existingCourse = await prisma.course.findUnique({
      where: { id: courseId }
    });

    if (!existingCourse) {
      return response.status(404).json({ message: "Course not found" });
    }

    await prisma.course.delete({
      where: { id: courseId }
    });

    return response.json({ message: "Course deleted" });
  } catch (error) {
    return next(error);
  }
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  console.error(error);
  response.status(500).json({ message: "Internal server error" });
});

app.listen(port, () => {
  console.log(`course-service listening on ${port}`);
});