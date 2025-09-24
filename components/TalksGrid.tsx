"use client";

import { useSearchParams } from "next/navigation";
import React, {
  use,
  useRef,
  useState,
  unstable_ViewTransition as ViewTransition,
} from "react";
import { getTalksAction } from "@/data/actions/talk";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import type { TalksResult } from "@/types/talk";
import type { Talk } from "@prisma/client";
import { TalkCard } from "./talk/TalkCard";
import { TalkDetails } from "./talk/TalkDetails";
import Skeleton from "./ui/Skeleton";
import Spinner from "./ui/Spinner";

type Props = {
  talksPromise: Promise<TalksResult>;
  search: string;
};

export default function TalksGrid({ talksPromise, search }: Props) {
  const { talks: initialTalks, totalPages } = use(talksPromise);
  const searchParams = useSearchParams();
  const activeFilters = Object.fromEntries(searchParams.entries());
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const [expandedTalkId, setExpandedTalkId] = useState<string | null>(null);
  const scrollPositionRef = useRef<number>(0);

  const {
    data: talks,
    ref,
    pageNumber,
    loading,
  } = useInfiniteScroll<Talk>(
    initialTalks,
    async () => {
      const TalksResult = await getTalksAction(activeFilters, pageNumber + 1);
      return TalksResult.talks;
    },
    totalPages
  );

  const filteredTalks = talks.filter((talk) => {
    return (
      talk.title.toLocaleLowerCase().includes(normalizedSearch) ||
      talk.speaker.toLocaleLowerCase().includes(normalizedSearch) ||
      talk.conference.toLocaleLowerCase().includes(normalizedSearch) ||
      (talk.tag && talk.tag.toLocaleLowerCase().includes(normalizedSearch))
    );
  });

  return expandedTalkId ? (
    <ViewTransition
      enter="slide-in"
      exit="slide-out"
      key={`key-${expandedTalkId}`}
      name={`talk-${expandedTalkId}`}
    >
      <TalkDetails
        talk={
          filteredTalks.find((talk) => {
            return talk.id === expandedTalkId;
          }) || null
        }
        closeAction={() => {
          setExpandedTalkId(null);
          scrollToPosition(scrollPositionRef.current);
        }}
      />
    </ViewTransition>
  ) : (
    <>
      <div
        suppressHydrationWarning
        className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3"
      >
        {filteredTalks.map((talk) => {
          return (
            <ViewTransition
              key={`talk-${talk.id}`}
              name={`talk-${talk.id}`}
              default="none"
            >
              <TalkCard
                talk={talk}
                selectAction={() => {
                  scrollPositionRef.current = window.scrollY;
                  setExpandedTalkId(talk.id);
                }}
              />
            </ViewTransition>
          );
        })}
      </div>
      {filteredTalks.length === 0 && (
        <div className="py-16 text-center text-gray-500 dark:text-gray-400">
          <div className="mb-3 text-5xl">🔍</div>
          <p className="mb-2 text-xl">No talks found</p>
          <p className="text-sm">Try adjusting your filters or search terms</p>
        </div>
      )}
      <div
        suppressHydrationWarning
        className="flex h-5 justify-center pt-5"
        ref={ref}
      >
        {loading && <Spinner />}
      </div>
    </>
  );
}

export function TalksGridSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <Skeleton />
      <Skeleton />
      <Skeleton />
    </div>
  );
}

function scrollToPosition(position: number) {
  setTimeout(() => {
    window.scrollTo({ behavior: "smooth", top: position });
  }, 100);
}
