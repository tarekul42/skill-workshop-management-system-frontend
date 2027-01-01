import { HydrationBoundary, dehydrate, QueryClient } from "@tanstack/react-query";
import { fetchCategories } from "@/lib/api/services";
import CategoriesPageClient from "./_CategoriesPageClient";

// Server-prefetch categories (same query key the client uses); failures
// degrade to the client's existing loading/empty states.
export default async function CategoriesPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 5 * 60 * 1000 } },
  });

  await queryClient.prefetchQuery({
    queryKey: ["public-categories"],
    queryFn: fetchCategories,
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CategoriesPageClient />
    </HydrationBoundary>
  );
}
