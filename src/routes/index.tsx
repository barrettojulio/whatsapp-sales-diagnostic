import { createFileRoute } from "@tanstack/react-router";
import DiagnosticoApp from "@/diagnostico/DiagnosticoApp";

export const Route = createFileRoute("/")({
  component: DiagnosticoApp,
});
