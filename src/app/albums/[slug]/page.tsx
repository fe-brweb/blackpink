import AlbumDetail from "@/components/AlbumDetail";
import { albums, getAlbum } from "@/data/albums";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return albums.map((album) => ({ slug: album.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const album = getAlbum(slug);
  return { title: album ? `${album.title} | BLACKPINK` : "BLACKPINK" };
}

export default async function AlbumPage({ params }: Props) {
  const { slug } = await params;
  const album = getAlbum(slug);
  if (!album) notFound();

  return <AlbumDetail album={album} />;
}
