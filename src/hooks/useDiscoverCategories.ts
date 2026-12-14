import { useCallback, useEffect, useRef, useState } from "react";
import type { DiscoverCategory } from "../types/discover.ts";
import { getDiscoverCategories } from "../services/discoverCategories.ts";

export type DiscoverCategoriesState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; categories: DiscoverCategory[] };

export function useDiscoverCategories(): DiscoverCategoriesState & { reload: () => void } {
  const [state, setState] = useState<DiscoverCategoriesState>({ status: "loading" });
  const mounted = useRef(false);
  const requestVersion = useRef(0);

  const reload = useCallback(() => {
    if (!mounted.current) return;

    const currentRequest = ++requestVersion.current;
    setState({ status: "loading" });
    void getDiscoverCategories()
      .then((response) => {
        if (!mounted.current || currentRequest !== requestVersion.current) return;
        setState(response.ok
          ? { status: "ready", categories: response.data }
          : { status: "error", message: response.error.message });
      })
      .catch(() => {
        if (!mounted.current || currentRequest !== requestVersion.current) return;
        setState({
          status: "error",
          message: "We could not load these topics. Please try again.",
        });
      });
  }, []);

  useEffect(() => {
    let effectActive = true;
    mounted.current = true;
    void Promise.resolve().then(() => {
      if (effectActive) reload();
    });
    return () => {
      effectActive = false;
      mounted.current = false;
    };
  }, [reload]);

  return { ...state, reload };
}
