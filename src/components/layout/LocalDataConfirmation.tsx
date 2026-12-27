"use client";

import { useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { BottomSheet, Button } from "@/components/ui/Primitives";
import { useApp } from "@/context/AppContext";

type Props = { onClose: () => void } & (
  | { action: "clear" }
  | { action: "restore"; file: File }
);

export function LocalDataConfirmation(props: Props) {
  const { clearDemoOrAllData, importDataJSON, notify, dict } = useApp();
  const [busy, setBusy] = useState(false);
  const clearing = props.action === "clear";

  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      if (props.action === "clear") {
        await clearDemoOrAllData();
      } else {
        const result = await importDataJSON(await props.file.text());
        notify(
          result.ok ? "تمت استعادة نسختك الاحتياطية بنجاح!" : result.error || "خطأ في الملف",
          result.ok ? "success" : "error"
        );
      }
    } catch {
      notify(clearing ? "تعذّر مسح البيانات المحلية." : "تعذّرت قراءة النسخة الاحتياطية.", "error");
    } finally {
      props.onClose();
    }
  }

  return (
    <BottomSheet
      open
      title={clearing ? "مسح البيانات المحلية؟" : "استعادة نسخة احتياطية؟"}
      sticker={clearing ? "suitcase" : "books"}
      onClose={() => { if (!busy) props.onClose(); }}
      className="data-confirmation"
    >
      <p className="text-center text-sm leading-loose">
        {props.action === "clear" ? (
          <>سيُمسح الحساب المحلي وجميع بيانات المفكّرة على هذا الجهاز. <strong className="text-danger">لا يمكن التراجع عن المسح.</strong></>
        ) : (
          <>ستُحدَّث بيانات مفكّرتك على هذا الجهاز من الملف <bdi className="font-bold">{props.file.name}</bdi>.</>
        )}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3" aria-busy={busy}>
        <Button variant="outline" disabled={busy} onClick={props.onClose}>{dict.common.cancel}</Button>
        <Button variant={clearing ? "danger" : "primary"} disabled={busy} onClick={confirm}>
          {clearing ? <Trash2 size={17} /> : <Upload size={17} />}
          {clearing ? "مسح نهائي" : "استعادة"}
        </Button>
      </div>
    </BottomSheet>
  );
}
