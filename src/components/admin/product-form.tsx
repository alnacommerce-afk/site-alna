import { useEffect, useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Sparkles, Trash2, Video } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { prepareProductImage } from "@/lib/admin/optimize-image";
import { parseCentsFromInput, slugify } from "@/lib/money";
import {
  defaultProductFormValues,
  emptySecondaryVariant,
  emptyVariant,
  productFormSchema,
  type ProductFormValues,
} from "@/lib/admin/product-schema";
import {
  clearNewProductDraft,
  getNewProductDraft,
  setNewProductDraft,
  type ProductDraftImage,
} from "@/lib/admin/product-draft-store";
import { CategorySelect } from "@/components/admin/category-select";
import { KitVariantDialog } from "@/components/admin/kit-variant-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

type AiSuggestion = {
  titleSuggestion: string;
  focusKeyword: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  imageAltTexts: string[];
};

type ImageItem = ProductDraftImage;

// Videos are stored in our own bucket, so keep them light: the store only downloads one when a customer plays it.
const MAX_VIDEO_BYTES = 8 * 1024 * 1024;
const COVER_MAX_SIDE = 640;
const STORAGE_MARKER = "/product-media/";

/** Storage path of a file in the product-media bucket, or null for an external link (old YouTube links). */
function storagePathOf(url: string | null): string | null {
  if (!url || !url.includes(STORAGE_MARKER)) return null;
  return decodeURIComponent(url.split(STORAGE_MARKER)[1] ?? "") || null;
}

type ExistingImage = { id: string; storage_path: string; alt_text: string; position: number };

function newKey() {
  return crypto.randomUUID();
}

// Garante uma chave local em cada variação primária (a secundária aponta para ela por essa chave).
function withLocalKeys(values: ProductFormValues): ProductFormValues {
  return {
    ...values,
    variants: values.variants.map((v) => ({ ...v, localKey: v.localKey || newKey() })),
  };
}

async function generateUniqueSlug(title: string) {
  const base = slugify(title) || "produto";
  let slug = base;
  for (let attempt = 1; attempt <= 20; attempt++) {
    const { data, error } = await supabase
      .from("products")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    if (!data) return slug;
    slug = `${base}-${attempt + 1}`;
  }
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

export function ProductForm({ productId }: { productId?: string }) {
  const router = useRouter();
  const mode = productId ? "edit" : "create";
  // Reused across remounts of this same tab (e.g. navigating away and back) so a half-filled
  // "novo produto" form isn't lost — only File blobs can't survive an actual page reload.
  const initialDraft = mode === "create" ? getNewProductDraft() : null;
  const [loadingInitial, setLoadingInitial] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [pendingValues, setPendingValues] = useState<ProductFormValues | null>(null);
  const [images, setImages] = useState<ImageItem[]>(initialDraft?.images ?? []);
  const [originalImages, setOriginalImages] = useState<ExistingImage[]>([]);
  const [originalVariantIds, setOriginalVariantIds] = useState<string[]>([]);
  const [kitOpen, setKitOpen] = useState(false);
  // Variação (secundária) cujo cartão pediu o kit; vazio = kit do produto, com a base escolhida no diálogo.
  const [kitBaseKey, setKitBaseKey] = useState<string | null>(null);
  // Ids (do banco) das variações já salvas e quantos kits cada uma tem. Kit só é criado em variação salva.
  const [savedVariantIds, setSavedVariantIds] = useState<Set<string>>(new Set());
  const [kitCountByBase, setKitCountByBase] = useState<Record<string, number>>({});
  async function refreshKitCounts(pid: string) {
    const { data: kitRows } = await supabase
      .from("product_variants")
      .select("kit_of_variant_id")
      .eq("product_id", pid)
      .not("kit_of_variant_id", "is", null);
    const counts: Record<string, number> = {};
    for (const row of kitRows ?? []) {
      const base = row.kit_of_variant_id as string;
      counts[base] = (counts[base] ?? 0) + 1;
    }
    setKitCountByBase(counts);
  }
  // Video (own file) + its cover image. The cover is what the customer sees in the gallery before pressing play.
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [existingVideoUrl, setExistingVideoUrl] = useState<string | null>(null);
  const [existingPosterUrl, setExistingPosterUrl] = useState<string | null>(null);
  const [removeVideo, setRemoveVideo] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiTitleSuggestion, setAiTitleSuggestion] = useState<string | null>(null);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: withLocalKeys(initialDraft?.values ?? defaultProductFormValues),
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "variants" });
  const {
    fields: secondaryFields,
    append: appendSecondary,
    remove: removeSecondary,
  } = useFieldArray({ control: form.control, name: "secondaryVariants" });
  const [hasSecondary, setHasSecondary] = useState(false);
  const variantValues = form.watch("variants") ?? [];
  const secondaryValues = form.watch("secondaryVariants") ?? [];
  const primaryOptions = variantValues.filter((v) => v.localKey);

  function appendPrimary() {
    append({ ...emptyVariant, localKey: newKey() });
  }

  // Remover uma primária também remove as secundárias ligadas a ela (senão ficariam sem primária).
  function removePrimary(index: number) {
    const key = form.getValues(`variants.${index}.localKey`);
    remove(index);
    const sec = form.getValues("secondaryVariants") ?? [];
    for (let i = sec.length - 1; i >= 0; i--) {
      if (key && sec[i]?.parentKey === key) removeSecondary(i);
    }
  }

  function disableSecondary() {
    if (secondaryFields.length > 0 && !window.confirm("Remover todas as variações secundárias deste produto?")) {
      return;
    }
    for (let i = secondaryFields.length - 1; i >= 0; i--) removeSecondary(i);
    setHasSecondary(false);
  }

  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
    if (mode === "create") setNewProductDraft({ values: form.getValues(), images });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, images]);

  useEffect(() => {
    if (mode !== "create") return;
    const subscription = form.watch((values) => {
      setNewProductDraft({ values: values as ProductFormValues, images: imagesRef.current });
    });
    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const title = form.watch("title");
  const description = form.watch("description");
  const categoryId = form.watch("categoryId");
  const seoKeywords = form.watch("seoKeywords") ?? [];

  async function runAiComplementa() {
    if (!title.trim()) {
      toast.error("Preencha o título antes de usar a IA complementa.");
      return;
    }

    setAiLoading(true);
    try {
      let categoryName: string | null = null;
      if (categoryId) {
        const { data } = await supabase
          .from("categories")
          .select("name")
          .eq("id", categoryId)
          .maybeSingle();
        categoryName = data?.name ?? null;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Sessão expirada. Faça login novamente.");

      const response = await fetch(
        `${import.meta.env["VITE_SUPABASE_URL"]}/functions/v1/product-seo-assist`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            title,
            description: description ?? "",
            categoryName,
            imageCount: images.length,
          }),
        },
      );

      const result = (await response.json()) as AiSuggestion & { error?: string };
      if (!response.ok || result.error) {
        throw new Error(result.error ?? "Erro ao consultar a IA.");
      }

      setAiTitleSuggestion(result.titleSuggestion);
      form.setValue("focusKeyword", result.focusKeyword);
      form.setValue("seoTitle", result.seoTitle);
      form.setValue("seoDescription", result.seoDescription);
      form.setValue("seoKeywords", result.seoKeywords);

      setImages((prev) =>
        prev.map((img, i) => ({ ...img, altText: result.imageAltTexts[i] ?? img.altText })),
      );

      toast.success("IA complementa: sugestões aplicadas. Confira a sugestão de título.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao consultar a IA.");
    } finally {
      setAiLoading(false);
    }
  }

  useEffect(() => {
    if (mode !== "edit" || !productId) return;
    const editingProductId = productId;

    async function loadProduct() {
      const { data: product, error } = await supabase
        .from("products")
        .select(
          "title, slug, description, video_url, video_poster_url, status, category_id, ncm, origem, cfop_venda_mesmo_estado, cfop_venda_outros_estados, cfop_exportacao, csosn, cest, focus_keyword, seo_title, seo_description, seo_keywords",
        )
        .eq("id", editingProductId)
        .single();

      if (error || !product) {
        toast.error("Não foi possível carregar o produto.");
        setLoadingInitial(false);
        return;
      }

      // Kits (variação com kit) são geridos no próprio diálogo: ficam fora do formulário para não serem apagados ao salvar.
      const { data: variants } = await supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", editingProductId)
        .is("kit_of_variant_id", null)
        .order("created_at");

      const { data: productImages } = await supabase
        .from("product_images")
        .select("id, storage_path, alt_text, position")
        .eq("product_id", editingProductId)
        .order("position");

      const loadedPrimaries = (variants ?? [])
        .filter((v) => !v.parent_variant_id)
        .map((v) => ({
          id: v.id,
          localKey: v.id,
          name: v.name,
          sku: v.sku ?? "",
          gtinEan: v.gtin_ean ?? "",
          stockQuantity: String(v.stock_quantity),
        }));
      const loadedSecondaries = (variants ?? [])
        .filter((v) => v.parent_variant_id)
        .map((v) => ({
          id: v.id,
          localKey: v.id,
          parentKey: v.parent_variant_id ?? "",
          coverKey: (productImages ?? []).find((img) => img.storage_path === v.cover_image_path)?.id ?? "",
          name: v.name,
          sku: v.sku ?? "",
          gtinEan: v.gtin_ean ?? "",
          stockQuantity: String(v.stock_quantity),
        }));
      setSavedVariantIds(new Set((variants ?? []).map((v) => v.id)));
      await refreshKitCounts(editingProductId);
      setHasSecondary(loadedSecondaries.length > 0);
      form.reset({
        title: product.title,
        categoryId: product.category_id ?? "",
        description: product.description ?? "",
        status: product.status,
        variants: loadedPrimaries,
        secondaryVariants: loadedSecondaries,
        ncm: product.ncm ?? "",
        origem: product.origem ?? "",
        cfopVendaMesmoEstado: product.cfop_venda_mesmo_estado ?? "",
        cfopVendaOutrosEstados: product.cfop_venda_outros_estados ?? "",
        cfopExportacao: product.cfop_exportacao ?? "",
        csosn: product.csosn ?? "",
        cest: product.cest ?? "",
        focusKeyword: product.focus_keyword ?? "",
        seoTitle: product.seo_title ?? "",
        seoDescription: product.seo_description ?? "",
        seoKeywords: product.seo_keywords ?? [],
      });
      setOriginalVariantIds((variants ?? []).map((v) => v.id));
      setExistingVideoUrl(product.video_url ?? null);
      setExistingPosterUrl(product.video_poster_url ?? null);

      const existing = productImages ?? [];
      setOriginalImages(existing);
      setImages(
        existing.map((img) => ({
          key: img.id,
          existingId: img.id,
          storagePath: img.storage_path,
          altText: img.alt_text,
          previewUrl: supabase.storage.from("product-media").getPublicUrl(img.storage_path).data
            .publicUrl,
        })),
      );
      setLoadingInitial(false);
    }

    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, productId]);

  function handleAddFiles(fileList: FileList | null) {
    if (!fileList) return;
    const newItems: ImageItem[] = Array.from(fileList).map((file) => ({
      key: newKey(),
      file,
      previewUrl: URL.createObjectURL(file),
      altText: "",
    }));
    setImages((prev) => [...prev, ...newItems]);
  }

  function moveImage(key: string, direction: -1 | 1) {
    setImages((prev) => {
      const from = prev.findIndex((img) => img.key === key);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const moved = next[from]!;
      next[from] = next[to]!;
      next[to] = moved;
      return next;
    });
  }

  function makeCover(key: string) {
    setImages((prev) => {
      const from = prev.findIndex((img) => img.key === key);
      if (from <= 0) return prev;
      return [prev[from]!, ...prev.slice(0, from), ...prev.slice(from + 1)];
    });
  }

  function removeImage(key: string) {
    setImages((prev) => prev.filter((img) => img.key !== key));
  }

  function handleVideoPick(file: File | null) {
    if (!file) return;
    if (file.type !== "video/mp4" && !file.name.toLowerCase().endsWith(".mp4")) {
      toast.error("O vídeo precisa ser um arquivo MP4.");
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      toast.error(`O vídeo tem ${(file.size / 1048576).toFixed(1)} MB. O limite é 8 MB (o ideal é cerca de 3 MB).`);
      return;
    }
    setVideoFile(file);
    setRemoveVideo(false);
  }

  function handleCoverPick(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("A capa precisa ser uma imagem.");
      return;
    }
    if (coverPreview?.startsWith("blob:")) URL.revokeObjectURL(coverPreview);
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setRemoveVideo(false);
  }

  function handleRemoveVideo() {
    setVideoFile(null);
    setCoverFile(null);
    setCoverPreview(null);
    setRemoveVideo(true);
  }

  async function saveProduct(values: ProductFormValues, chosenStatus: "draft" | "published") {
    if (images.length === 0) {
      toast.error("Adicione pelo menos uma foto do produto.");
      return;
    }
    const keepsVideo = !removeVideo && (videoFile || existingVideoUrl);
    if (videoFile && !coverFile && !existingPosterUrl) {
      toast.error("Adicione também a capa do vídeo (a imagem que aparece antes do play).");
      return;
    }
    if (coverFile && !keepsVideo) {
      toast.error("Você escolheu uma capa, mas falta enviar o vídeo.");
      return;
    }

    // Antes de gravar: SKU repetido no próprio cadastro ou já usado em outra variação do banco.
    const skusDoFormulario = [
      ...values.variants.map((v) => ({ sku: (v.sku ?? "").trim(), nome: v.name, id: v.id })),
      ...(values.secondaryVariants ?? []).map((s) => ({ sku: (s.sku ?? "").trim(), nome: s.name, id: s.id })),
    ];
    const skusVistos = new Set<string>();
    for (const s of skusDoFormulario) {
      if (!s.sku) continue; // primária com secundárias pode não ter SKU
      if (skusVistos.has(s.sku)) {
        toast.error(`O SKU "${s.sku}" está repetido no próprio cadastro (variação "${s.nome}"). Cada variação precisa de um SKU diferente.`);
        return;
      }
      skusVistos.add(s.sku);
    }
    const skusParaBuscar = skusDoFormulario.map((s) => s.sku).filter(Boolean);
    const { data: skusNoBanco, error: erroBuscaSku } = skusParaBuscar.length
      ? await supabase.from("product_variants").select("id, sku, products(title)").in("sku", skusParaBuscar)
      : { data: [], error: null };
    if (erroBuscaSku) {
      toast.error("Não foi possível verificar os SKUs agora. Tente de novo.");
      return;
    }
    const idsDoFormulario = new Set(skusDoFormulario.map((s) => s.id).filter(Boolean));
    const conflito = (skusNoBanco ?? []).find((e) => !idsDoFormulario.has(e.id));
    if (conflito) {
      const tituloOutro = (conflito as { products?: { title?: string } | null }).products?.title ?? "outro produto";
      toast.error(`O SKU "${conflito.sku}" já está em uso no produto "${tituloOutro}". Troque o SKU desta variação.`);
      return;
    }

    setSaving(true);
    let produtoCriadoId: string | null = null;
    try {
      let currentProductId: string;
      const fiscalAndSeoPayload = {
        ncm: values.ncm || null,
        origem: values.origem || null,
        cfop_venda_mesmo_estado: values.cfopVendaMesmoEstado || null,
        cfop_venda_outros_estados: values.cfopVendaOutrosEstados || null,
        cfop_exportacao: values.cfopExportacao || null,
        csosn: values.csosn || null,
        cest: values.cest || null,
        focus_keyword: values.focusKeyword || null,
        seo_title: values.seoTitle || null,
        seo_description: values.seoDescription || null,
        seo_keywords: values.seoKeywords ?? [],
      };

      if (mode === "create") {
        const slug = await generateUniqueSlug(values.title);
        const { data, error } = await supabase
          .from("products")
          .insert({
            title: values.title,
            category_id: values.categoryId,
            description: values.description || null,
            status: chosenStatus,
            slug,
            ...fiscalAndSeoPayload,
          })
          .select("id")
          .single();
        if (error || !data) throw error ?? new Error("Falha ao criar produto.");
        currentProductId = data.id;
        produtoCriadoId = data.id;
      } else {
        currentProductId = productId!;
        const { error } = await supabase
          .from("products")
          .update({
            title: values.title,
            category_id: values.categoryId,
            description: values.description || null,
            status: chosenStatus,
            ...fiscalAndSeoPayload,
          })
          .eq("id", currentProductId);
        if (error) throw error;
      }

      const currentVariantIds = new Set(
        [...values.variants, ...(values.secondaryVariants ?? [])].filter((v) => v.id).map((v) => v.id!),
      );
      const variantIdsToDelete = originalVariantIds.filter((id) => !currentVariantIds.has(id));
      if (variantIdsToDelete.length > 0) {
        // Secundárias primeiro: a primária não pode ser apagada enquanto tiver secundária ligada a ela.
        const { error: secError } = await supabase
          .from("product_variants")
          .delete()
          .in("id", variantIdsToDelete)
          .not("parent_variant_id", "is", null);
        if (secError) throw secError;
        const { error } = await supabase
          .from("product_variants")
          .delete()
          .in("id", variantIdsToDelete)
          .is("parent_variant_id", null);
        if (error) throw error;
      }

      const primaryDbIds = new Map<string, string>(); // localKey da primária -> id no banco
      for (const variant of values.variants) {
        const commonFields = {
          product_id: currentProductId,
          name: variant.name,
          sku: (variant.sku ?? "").trim() || null,
          gtin_ean: variant.gtinEan || null,
        };

        if (variant.id) {
          // Preço fica em Admin > Precificação e estoque em Admin > Estoque (nunca tocados aqui na edição).
          const { error } = await supabase
            .from("product_variants")
            .update(commonFields)
            .eq("id", variant.id);
          if (error) throw error;
          if (variant.localKey) primaryDbIds.set(variant.localKey, variant.id);
        } else {
          // Variação nova: o preço informado no cadastro é gravado uma única vez.
          const { data, error } = await supabase
            .from("product_variants")
            .insert({
              ...commonFields,
              price_cents: 0,
              stock_quantity: 0,
              compare_at_price_cents: null,
            })
            .select("id")
            .single();
          if (error) throw error;
          if (variant.localKey && data) primaryDbIds.set(variant.localKey, data.id);
        }
      }

      const currentImageDbIds = new Set(
        images.filter((img) => img.existingId).map((img) => img.existingId!),
      );
      const imagesToDelete = originalImages.filter((img) => !currentImageDbIds.has(img.id));
      for (const img of imagesToDelete) {
        await supabase.storage.from("product-media").remove([img.storage_path]);
        await supabase.from("product_images").delete().eq("id", img.id);
      }

      const imagePathByKey = new Map<string, string>();
      for (const [i, img] of images.entries()) {
        // Sem IA complementa, o alt cai pro título — nunca fica vazio, e a IA complementa
        // continua podendo melhorar isso depois (ver aviso de "faltando IA" no catálogo).
        const altText = img.altText.trim() || values.title;
        if (img.existingId) {
          if (img.storagePath) imagePathByKey.set(img.key, img.storagePath);
          const { error } = await supabase
            .from("product_images")
            .update({ alt_text: altText, position: i })
            .eq("id", img.existingId);
          if (error) throw error;
        } else if (img.file) {
          // Shrink and convert to WebP first; the file name is a fresh UUID, so it can be cached for a year.
          const prepared = await prepareProductImage(img.file);
          const path = `${currentProductId}/${crypto.randomUUID()}.${prepared.extension}`;
          imagePathByKey.set(img.key, path);
          const { error: uploadError } = await supabase.storage
            .from("product-media")
            .upload(path, prepared.body, {
              contentType: prepared.contentType,
              cacheControl: "31536000",
            });
          if (uploadError) throw uploadError;

          const { error: insertError } = await supabase.from("product_images").insert({
            product_id: currentProductId,
            storage_path: path,
            alt_text: altText,
            position: i,
          });
          if (insertError) throw insertError;
        }
      }

      // Variações secundárias: ligadas à primária, com preço (só na criação), SKU e foto de capa opcional.
      for (const sec of values.secondaryVariants ?? []) {
        const parentId = sec.parentKey ? primaryDbIds.get(sec.parentKey) : undefined;
        if (!parentId) throw new Error(`A variação "${sec.name}" não está ligada a uma primária válida.`);
        const coverPath = sec.coverKey ? imagePathByKey.get(sec.coverKey) ?? null : null;
        const commonFields = {
          product_id: currentProductId,
          name: sec.name,
          sku: sec.sku,
          gtin_ean: sec.gtinEan || null,
          parent_variant_id: parentId,
          cover_image_path: coverPath,
        };
        if (sec.id) {
          const { error } = await supabase.from("product_variants").update(commonFields).eq("id", sec.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from("product_variants").insert({
            ...commonFields,
            price_cents: 0,
            stock_quantity: 0,
            compare_at_price_cents: null,
          });
          if (error) throw error;
        }
      }

      // Video + cover: upload the new files, then point the product at them (and clean up what was replaced).
      if (videoFile || coverFile || removeVideo) {
        const oldPaths = [storagePathOf(existingVideoUrl), storagePathOf(existingPosterUrl)];
        const publicUrl = (path: string) => supabase.storage.from("product-media").getPublicUrl(path).data.publicUrl;
        let nextVideoUrl = removeVideo ? null : existingVideoUrl;
        let nextPosterUrl = removeVideo ? null : existingPosterUrl;
        const replaced: (string | null)[] = removeVideo ? oldPaths : [];

        if (!removeVideo && videoFile) {
          const path = `${currentProductId}/video-${crypto.randomUUID()}.mp4`;
          const { error: videoError } = await supabase.storage
            .from("product-media")
            .upload(path, videoFile, { contentType: "video/mp4", cacheControl: "31536000" });
          if (videoError) throw videoError;
          nextVideoUrl = publicUrl(path);
          replaced.push(storagePathOf(existingVideoUrl));
        }
        if (!removeVideo && coverFile) {
          const prepared = await prepareProductImage(coverFile, COVER_MAX_SIDE);
          const path = `${currentProductId}/video-capa-${crypto.randomUUID()}.${prepared.extension}`;
          const { error: coverError } = await supabase.storage
            .from("product-media")
            .upload(path, prepared.body, { contentType: prepared.contentType, cacheControl: "31536000" });
          if (coverError) throw coverError;
          nextPosterUrl = publicUrl(path);
          replaced.push(storagePathOf(existingPosterUrl));
        }

        const { error: videoSaveError } = await supabase
          .from("products")
          .update({ video_url: nextVideoUrl, video_poster_url: nextPosterUrl })
          .eq("id", currentProductId);
        if (videoSaveError) throw videoSaveError;

        const toRemove = replaced.filter((p): p is string => !!p);
        if (toRemove.length) await supabase.storage.from("product-media").remove(toRemove);
      }

      if (mode === "create") clearNewProductDraft();
      toast.success(mode === "create" ? "Produto criado." : "Produto atualizado.");
      router.navigate({ to: "/admin/catalogo" });
    } catch (err) {
      // Se o produto acabou de ser criado e as variações falharam, desfaz para não ficar salvo pela metade.
      if (produtoCriadoId) {
        await supabase.from("product_variants").delete().eq("product_id", produtoCriadoId);
        await supabase.from("products").delete().eq("id", produtoCriadoId);
      }
      // Erros do banco (PostgREST) não são instância de Error: pega a mensagem e o código reais.
      const codigo = (err as { code?: string } | null)?.code;
      const mensagem = (err as { message?: string } | null)?.message;
      toast.error(
        codigo === "23505"
          ? "Este SKU já está cadastrado em outra variação. Troque o SKU e tente de novo."
          : mensagem || "Erro ao salvar o produto.",
      );
    } finally {
      setSaving(false);
      setPendingValues(null);
    }
  }

  if (loadingInitial) {
    return <p className="text-sm text-muted-foreground">Carregando produto...</p>;
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => setPendingValues(values))}
        className="space-y-6"
      >
        <div className="flex items-center justify-between gap-4 rounded-lg border border-dashed bg-muted/30 p-4">
          <div>
            <p className="text-sm font-medium text-[#12294f]">IA complementa</p>
            <p className="text-xs text-muted-foreground">
              Pesquisa os melhores termos de SEO para este anúncio e preenche automaticamente
              palavra-chave de foco, meta título/descrição, termos de busca e o texto alternativo
              das fotos. O título só é atualizado se você aceitar a sugestão.
            </p>
          </div>
          <Button type="button" variant="secondary" disabled={aiLoading} onClick={runAiComplementa}>
            <Sparkles className="mr-2 h-4 w-4" />
            {aiLoading ? "Analisando..." : "IA complementa"}
          </Button>
        </div>

        <Tabs defaultValue="basico">
          <TabsList>
            <TabsTrigger value="basico">Básico</TabsTrigger>
            <TabsTrigger value="midia">Mídia</TabsTrigger>
            <TabsTrigger value="fiscal">Fiscal</TabsTrigger>
            <TabsTrigger value="variacoes">Variações ({fields.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="basico" className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center gap-1.5">
                    <FormLabel>Título ({title?.length ?? 0}/60)</FormLabel>
                    {aiTitleSuggestion && aiTitleSuggestion !== field.value ? (
                      <Popover>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            className="text-amber-500 hover:text-amber-600"
                            aria-label="Sugestão de título da IA"
                          >
                            <Sparkles className="h-4 w-4" />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80 space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Sugestão de título (SEO)
                          </p>
                          <p className="text-sm">{aiTitleSuggestion}</p>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              field.onChange(aiTitleSuggestion);
                              setAiTitleSuggestion(null);
                            }}
                          >
                            Usar sugestão
                          </Button>
                        </PopoverContent>
                      </Popover>
                    ) : null}
                  </div>
                  <FormControl>
                    <Input
                      {...field}
                      maxLength={60}
                      placeholder="Ex: Tábua de Madeira para Frios"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Categoria</FormLabel>
                  <FormControl>
                    <CategorySelect value={field.value} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={6} placeholder="Descreva o produto..." />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-3 rounded-lg border p-4">
              <div>
                <Label className="flex items-center gap-1.5">
                  <Video className="h-4 w-4" /> Vídeo do produto
                </Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  Envie o vídeo em <strong>MP4 de até 8 MB</strong> (o ideal é cerca de 3 MB, para a página abrir
                  rápido) e a <strong>capa</strong> que o cliente vê antes de apertar o play. O vídeo aparece como a
                  2ª miniatura da galeria.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="product-video-file" className="text-xs">
                    Vídeo (MP4)
                  </Label>
                  <Input
                    id="product-video-file"
                    type="file"
                    accept="video/mp4"
                    onChange={(event) => handleVideoPick(event.target.files?.[0] ?? null)}
                  />
                  <p className="text-xs text-muted-foreground">
                    {videoFile
                      ? `Novo: ${videoFile.name} (${(videoFile.size / 1048576).toFixed(1)} MB)`
                      : existingVideoUrl && !removeVideo
                        ? storagePathOf(existingVideoUrl)
                          ? "Vídeo atual enviado. Escolha outro arquivo para trocar."
                          : "Vídeo atual: link externo antigo. Envie um arquivo MP4 para substituir."
                        : "Nenhum vídeo."}
                  </p>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="product-video-cover" className="text-xs">
                    Capa do vídeo (imagem)
                  </Label>
                  <div className="flex items-center gap-3">
                    {coverPreview || (existingPosterUrl && !removeVideo) ? (
                      <img
                        src={coverPreview ?? existingPosterUrl ?? ""}
                        alt="Capa do vídeo"
                        className="h-16 w-16 shrink-0 rounded border object-cover"
                      />
                    ) : (
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-dashed text-[10px] text-muted-foreground">
                        sem capa
                      </span>
                    )}
                    <Input
                      id="product-video-cover"
                      type="file"
                      accept="image/*"
                      onChange={(event) => handleCoverPick(event.target.files?.[0] ?? null)}
                    />
                  </div>
                </div>
              </div>
              {videoFile || coverFile || (existingVideoUrl && !removeVideo) ? (
                <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={handleRemoveVideo}>
                  <Trash2 className="mr-1 h-4 w-4" /> Remover vídeo
                </Button>
              ) : null}
              {removeVideo ? (
                <p className="text-xs text-amber-700">O vídeo será removido quando você salvar o produto.</p>
              ) : null}
            </div>

            <div className="space-y-3 rounded-lg border p-4">
              <p className="text-sm font-medium text-[#12294f]">
                SEO (preenchido pela IA complementa)
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="focusKeyword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Palavra-chave de foco</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Ex: tábua de madeira para frios" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="seoTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">SEO title (meta título)</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={60} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="seoDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">SEO description (meta descrição)</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={2} maxLength={160} />
                    </FormControl>
                  </FormItem>
                )}
              />
              {seoKeywords.length > 0 ? (
                <div>
                  <p className="mb-1 text-xs font-medium text-muted-foreground">
                    Termos de busca relacionados
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {seoKeywords.map((keyword) => (
                      <Badge key={keyword} variant="secondary">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </TabsContent>

          <TabsContent value="midia" className="space-y-4">
            <div>
              <Label htmlFor="product-photos">Fotos</Label>
              <Input
                id="product-photos"
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => handleAddFiles(event.target.files)}
                className="mt-1"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                O texto alternativo (alt) de cada foto é gerado pela IA complementa. Sem isso, o
                produto salva usando o título como alt e fica marcado com um ⚠ no catálogo até você
                complementar.
              </p>
            </div>

            {images.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma foto adicionada ainda.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {images.map((img, index) => (
                  <Card key={img.key}>
                    <CardContent className="flex gap-3 p-3">
                      <img
                        src={img.previewUrl}
                        alt=""
                        className="h-20 w-20 shrink-0 rounded object-cover"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <Label className="text-xs">Texto alternativo (alt)</Label>
                          {index === 0 ? <Badge>Capa</Badge> : null}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {img.altText || "Ainda não complementado — vai salvar usando o título."}
                        </p>
                        <div className="flex items-center gap-1 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            disabled={index === 0}
                            onClick={() => moveImage(img.key, -1)}
                            aria-label="Mover para antes"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            disabled={index === images.length - 1}
                            onClick={() => moveImage(img.key, 1)}
                            aria-label="Mover para depois"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                          {index > 0 ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => makeCover(img.key)}
                            >
                              Tornar capa
                            </Button>
                          ) : null}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeImage(img.key)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="fiscal" className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Dados fiscais do produto — armazenados para uso futuro na emissão de nota fiscal. Um
              único conjunto de valores vale para todas as variações deste produto.
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="ncm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>NCM</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="origem"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Origem</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="csosn"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CSOSN</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cest"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CEST</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cfopVendaMesmoEstado"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CFOP venda mesmo estado</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cfopVendaOutrosEstados"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CFOP venda outros estados</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cfopExportacao"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CFOP exportação</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </TabsContent>

          <TabsContent value="variacoes" className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Preço não é definido aqui — ajuste em{" "}
              <span className="font-medium text-[#12294f]">Admin &gt; Precificação</span> depois de
              publicar o produto. Nome, SKU, dimensões e peso do pacote abaixo são o que o Melhor
              Envio usa para calcular o frete.
            </p>
            {fields.map((field, index) => (
              <Card key={field.id}>
                <CardContent className="space-y-4 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
                      <FormField
                        control={form.control}
                        name={`variants.${index}.name`}
                        render={({ field }) => (
                          <FormItem className="col-span-2">
                            <FormLabel>Nome da variação</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Ex: Azul / P" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`variants.${index}.sku`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              SKU{" "}
                              <span className="text-xs font-normal text-muted-foreground">
                                (opcional se esta variação tiver secundária: a venda usa o SKU da secundária)
                              </span>
                            </FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="ALNA-0001" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`variants.${index}.gtinEan`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>GTIN / EAN</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="7891234567890" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={fields.length === 1}
                      onClick={() => removePrimary(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            <Button type="button" variant="outline" onClick={appendPrimary}>
              + Adicionar variação
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!productId}
              title={productId ? undefined : "Salve o produto antes de criar kits"}
              onClick={() => {
                setKitBaseKey(null);
                setKitOpen(true);
              }}
            >
              + Variação com kit
            </Button>
            {productId ? (
              <KitVariantDialog
                open={kitOpen}
                onOpenChange={(open) => {
                  setKitOpen(open);
                  if (!open) {
                    setKitBaseKey(null);
                    refreshKitCounts(productId);
                  }
                }}
                productId={productId}
                presetBaseId={kitBaseKey}
              />
            ) : null}
            <div className="space-y-3 border-t pt-4">
              <div>
                <p className="text-sm font-medium text-[#12294f]">Este produto tem variação secundária?</p>
                <p className="text-xs text-muted-foreground">
                  Ex.: primária = cor, secundária = tamanho. Cada secundária é ligada a uma primária.
                </p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant={hasSecondary ? "default" : "outline"} onClick={() => setHasSecondary(true)}>
                  Sim
                </Button>
                <Button type="button" variant={hasSecondary ? "outline" : "default"} onClick={disableSecondary}>
                  Não
                </Button>
              </div>

              {hasSecondary && (
                <div className="space-y-4">
                  {primaryOptions.length === 0 && (
                    <p className="text-xs text-muted-foreground">Crie primeiro uma variação primária acima.</p>
                  )}
                  {secondaryFields.map((field, index) => (
                    <Card key={field.id}>
                      <CardContent className="space-y-4 p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
                            <FormField
                              control={form.control}
                              name={`secondaryVariants.${index}.parentKey`}
                              render={({ field }) => (
                                <FormItem className="col-span-2">
                                  <FormLabel>Relacionar com a primária</FormLabel>
                                  <Select value={field.value ?? ""} onValueChange={field.onChange}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Escolha a primária" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {primaryOptions.map((p) => (
                                        <SelectItem key={p.localKey} value={p.localKey ?? ""}>
                                          {p.name || "Variação sem nome"}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`secondaryVariants.${index}.name`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Nome da variação</FormLabel>
                                  <FormControl>
                                    <Input {...field} placeholder="Ex: P" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`secondaryVariants.${index}.sku`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>SKU</FormLabel>
                                  <FormControl>
                                    <Input {...field} placeholder="ALNA-0001" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`secondaryVariants.${index}.gtinEan`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>GTIN / EAN</FormLabel>
                                  <FormControl>
                                    <Input {...field} placeholder="7891234567890" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`secondaryVariants.${index}.coverKey`}
                              render={({ field }) => (
                                <FormItem className="col-span-2 sm:col-span-3">
                                  <FormLabel>Foto de capa (opcional)</FormLabel>
                                  <div className="flex items-center gap-3">
                                    {images.find((img) => img.key === field.value)?.previewUrl && (
                                      <img
                                        src={images.find((img) => img.key === field.value)?.previewUrl}
                                        alt=""
                                        className="h-12 w-12 rounded object-cover"
                                      />
                                    )}
                                    <Select
                                      value={field.value || "__none__"}
                                      onValueChange={(v) => field.onChange(v === "__none__" ? "" : v)}
                                    >
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        <SelectItem value="__none__">Sem foto de capa</SelectItem>
                                        {images.map((img, i) => (
                                          <SelectItem key={img.key} value={img.key}>
                                            Foto {i + 1}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={!productId || !savedVariantIds.has(field.localKey ?? "")}
                              title={
                                !productId || !savedVariantIds.has(field.localKey ?? "")
                                  ? "Salve o produto antes de criar o kit desta variação"
                                  : undefined
                              }
                              onClick={() => {
                                setKitBaseKey(field.localKey ?? null);
                                setKitOpen(true);
                              }}
                            >
                              + Variação com kit
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                const kits = kitCountByBase[field.localKey ?? ""] ?? 0;
                                if (
                                  kits > 0 &&
                                  !window.confirm(
                                    `Esta variação tem ${kits} kit(s). Ao salvar, os kits dela também serão apagados. Continuar?`,
                                  )
                                )
                                  return;
                                removeSecondary(index);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    disabled={primaryOptions.length === 0}
                    onClick={() => appendSecondary({ ...emptySecondaryVariant, localKey: newKey() })}
                  >
                    + Adicionar variação secundária
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (mode === "create") clearNewProductDraft();
              router.navigate({ to: "/admin/catalogo" });
            }}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={saving}>
            {mode === "create" ? "Criar produto" : "Salvar alterações"}
          </Button>
        </div>
      </form>


      <Dialog
        open={pendingValues !== null}
        onOpenChange={(open) => !open && !saving && setPendingValues(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>O que deseja fazer?</DialogTitle>
            <DialogDescription>
              Publicado aparece na loja; rascunho fica salvo só aqui no painel.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => pendingValues && saveProduct(pendingValues, "draft")}
            >
              Salvar como rascunho
            </Button>
            <Button
              type="button"
              disabled={saving}
              onClick={() => pendingValues && saveProduct(pendingValues, "published")}
            >
              {saving ? "Salvando..." : "Publicar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Form>
  );
}
