import LetterApp from "@/components/LetterApp";
import { isAuthenticated } from "@/lib/auth";

export default async function HomePage() {
  const initiallyAuthed = await isAuthenticated();
  return <LetterApp initiallyAuthed={initiallyAuthed} />;
}
