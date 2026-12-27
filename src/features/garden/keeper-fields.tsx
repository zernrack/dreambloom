import { useLanguage } from "@/lib/i18n/client";
import { Input } from "@/components/ui/input";
import { fields, presets, isAppearance, type Appearance } from "./sanctuary";
import { limits, validText } from "@/lib/text";
import styles from "./garden.module.css";
export function KeeperFields({
  keeper,
  update,
  keeperName,
  rename,
  warn,
  demo = false,
}: {
  keeper: Appearance;
  update: (v: Appearance) => void;
  keeperName: string;
  rename: (v: string) => void;
  warn: (n: number) => void;
  demo?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <>
      {" "}
      <label className="flex min-h-11 items-center gap-2">
        <input
          className="size-5"
          type="checkbox"
          checked={keeper.visible}
          onChange={(e) => update({ ...keeper, visible: e.target.checked })}
        />
        {demo ? t.show : t.showSaved}
      </label>
      <div className={styles.options}>
        <label className="block">
          {t.nickname}
          <Input
            type="text"
            placeholder={t.optional}
            className="block h-11"
            autoComplete="off"
            spellCheck={false}

            value={keeperName}
            onChange={(event) => {
              const value = event.target.value;
              if (validText(value, limits.keeper)) {
                rename(value);
                warn(0);
              } else warn(limits.keeper);
            }}
          />
        </label>
        {fields.map((k) => (
          <label key={k}>
            {t[k]}
            <select
              value={keeper[k]}
              onChange={(e) => {
                const next = { ...keeper, [k]: e.target.value };
                if (isAppearance(next)) update(next);
              }}
            >
              {Object.keys(presets[k]).map((v) => (
                <option key={v} value={v}>
                  {t[v as keyof typeof t]}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </>
  );
}
