import Meeting from "./meeting";

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  return <Meeting room={(await params).id}/>;
}
