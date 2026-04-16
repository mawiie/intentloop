import { isDemoMode } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MemoryRepository } from "@/lib/data/memory-repository";
import { SupabaseRepository } from "@/lib/data/supabase-repository";
import type { AppRepository } from "@/lib/data/repository";

let memoryRepository: MemoryRepository | null = null;

export async function getRepository(): Promise<AppRepository> {
  if (isDemoMode) {
    memoryRepository ??= new MemoryRepository();
    return memoryRepository;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    memoryRepository ??= new MemoryRepository();
    return memoryRepository;
  }

  return new SupabaseRepository(supabase);
}
