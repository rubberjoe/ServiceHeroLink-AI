import { OpportunityForm } from "@/components/OpportunityForm";

export default function EditOpportunityPage({ params }: { params: { id: string } }) {
  return <OpportunityForm editId={params.id} />;
}
