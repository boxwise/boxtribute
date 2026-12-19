import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { date2String } from "../utils/chart";
import i18next from "../../utils/i18n";

export default function useTimerange() {
  const [searchParams] = useSearchParams();

  const interval = useMemo(
    () => ({
      start: new Date(searchParams.get("from") as string),
      end: new Date(searchParams.get("to") as string),
    }),
    [searchParams],
  );

  const timerange = useMemo(
    () =>
      i18next.t("fromDate2StringToEnd", "from {{date2String}} to {{end}}", {
        date2String: date2String(interval.start),
        end: date2String(interval.end),
      }),
    [interval],
  );

  return { timerange, interval };
}
