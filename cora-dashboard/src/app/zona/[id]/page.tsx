import { redirect } from "next/navigation";

export default function ZonaPage({ params }: { params: { id: string } }) {
  redirect(`/zona/${params.id}/antes`);
}

