import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/admin/marketing/avaliacoes/")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  component: AvaliacoesPage,
});

type ReviewRow = {
  id: string;
  author_name: string;
  rating: number;
  comment: string | null;
  approved: boolean;
  created_at: string;
  order_id: string | null;
  products: { title: string } | null;
};

function AvaliacoesPage() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState<ReviewRow | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("product_reviews")
      .select("id, author_name, rating, comment, approved, created_at, order_id, products(title)")
      .order("created_at", { ascending: false });
    if (error) toast.error("Não foi possível carregar as avaliações.");
    setReviews((data ?? []) as unknown as ReviewRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleApproved(review: ReviewRow) {
    const next = !review.approved;
    const { error } = await supabase.from("product_reviews").update({ approved: next }).eq("id", review.id);
    if (error) {
      toast.error("Não foi possível atualizar a avaliação.");
      return;
    }
    toast.success(next ? "Avaliação publicada na página do produto." : "Avaliação escondida da página do produto.");
    load();
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const { error } = await supabase.from("product_reviews").delete().eq("id", toDelete.id);
    setToDelete(null);
    if (error) {
      toast.error("Não foi possível excluir a avaliação.");
      return;
    }
    toast.success("Avaliação excluída.");
    load();
  }

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Avaliações</h1>
        <p className="text-sm text-muted-foreground">
          Avaliações dos clientes. Só aparecem na página do produto depois de publicadas.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma avaliação ainda.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Produto</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Nota</TableHead>
              <TableHead>Comentário</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reviews.map((review) => (
              <TableRow key={review.id}>
                <TableCell className="whitespace-nowrap text-xs">
                  {new Date(review.created_at).toLocaleDateString("pt-BR")}
                </TableCell>
                <TableCell className="max-w-[200px] truncate text-sm">{review.products?.title ?? "—"}</TableCell>
                <TableCell className="text-sm">{review.author_name}</TableCell>
                <TableCell>
                  <div className="flex text-[#f5a623]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="h-3.5 w-3.5" fill={n <= review.rating ? "currentColor" : "none"} />
                    ))}
                  </div>
                </TableCell>
                <TableCell className="max-w-[320px] text-sm text-muted-foreground">{review.comment ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={review.approved ? "default" : "secondary"}>
                    {review.approved ? "Publicada" : "Escondida"}
                  </Badge>
                </TableCell>
                <TableCell className="space-x-2 text-right whitespace-nowrap">
                  <Button size="sm" variant="outline" onClick={() => toggleApproved(review)}>
                    {review.approved ? "Esconder" : "Publicar"}
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => setToDelete(review)}>
                    Excluir
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir esta avaliação?</AlertDialogTitle>
            <AlertDialogDescription>
              A avaliação de {toDelete?.author_name} será apagada e não pode ser recuperada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
