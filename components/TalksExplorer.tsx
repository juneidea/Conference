"use client";

import { X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import React, {
  Suspense,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  useTransition,
  unstable_ViewTransition as ViewTransition,
} from "react";
import type { TalksResult } from "@/types/talk";
import { updateThemeColor } from "@/utils/themeColors";
import TalksGrid, { TalksGridSkeleton } from "./TalksGrid";
import Button from "./ui/Button";
import SearchField from "./ui/SearchField";

type Props = {
  talksPromise: Promise<TalksResult>;
};

export default function TalksExplorer({ talksPromise }: Props) {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const isSearching = search !== deferredSearch;
  const searchParams = useSearchParams();

  return (
    <>
      <SearchField
        value={search}
        name="search"
        isSearching={isSearching}
        placeholder="Search by title, description, speaker, conference, or tag..."
        onChange={(e) => {
          setSearch(e.currentTarget.value);
        }}
      />
      <ActiveFilters />
      <Suspense
        fallback={
          <ViewTransition exit="slide-down">
            <TalksGridSkeleton />
          </ViewTransition>
        }
      >
        <ViewTransition
          key={searchParams.toString()}
          enter="slide-up"
          exit="slide-down"
          default="none"
        >
          <TalksGrid talksPromise={talksPromise} search={deferredSearch} />
        </ViewTransition>
      </Suspense>
    </>
  );
}

function ActiveFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const documentRef = useRef<Document | null>(null);

  const filterGroups = new Map<string, string[]>();
  if (searchParams) {
    Array.from(searchParams.entries()).forEach(([key, value]) => {
      if (value && value.trim() !== "") {
        if (!filterGroups.has(key)) {
          filterGroups.set(key, []);
        }
        filterGroups.get(key)!.push(value);
      }
    });
  }

  useEffect(() => {
    documentRef.current = document;
  }, []);

  return filterGroups.size > 0 ? (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap gap-2">
        {Array.from(filterGroups.entries()).map(([key, values]) => {
          return (
            <span
              key={key}
              className="bg-primary/20 text-primary inline-flex items-center gap-2 rounded-full px-2 py-1 text-xs font-medium"
            >
              <span className="capitalize">{key}: </span>
              <span>{values.join(", ")}</span>
            </span>
          );
        })}
      </div>
      <Button
        loading={isPending}
        onClick={(items) => {
          updateThemeColor([], documentRef);
          startTransition(() => {
            router.push("/?");
          });
        }}
        variant="secondary"
        type="button"
      >
        <div className="flex items-center gap-2 cursor-pointer">
          <X width={16} height={16} aria-hidden="true" />
          Clear
        </div>
      </Button>
    </div>
  ) : (
    <></>
  );
}
