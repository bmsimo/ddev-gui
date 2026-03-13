import { useState, useEffect } from "react";
import { Save, RefreshCw } from "lucide-react";
import Editor from "react-simple-code-editor";
import Prism from "prismjs";
import "prismjs/components/prism-yaml";
import "prismjs/themes/prism-tomorrow.css";
import { readProjectConfig, writeProjectConfig } from "../../services/ddevService";
import { Button } from "../ui/Button";
import { Spinner } from "../ui/Spinner";
import { toast } from "../ui/Toast";

interface ConfigEditorProps {
  approot: string;
}

export function ConfigEditor({ approot }: ConfigEditorProps) {
  const [content, setContent] = useState("");
  const [original, setOriginal] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const yaml = await readProjectConfig(approot);
      setContent(yaml);
      setOriginal(yaml);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [approot]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async () => {
    setSaving(true);
    try {
      await writeProjectConfig(approot, content);
      setOriginal(content);
      toast("success", "config.yaml saved — restart the project to apply changes");
    } catch (err) {
      toast("error", String(err));
    } finally {
      setSaving(false);
    }
  };

  const isDirty = content !== original;

  if (loading)
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );

  if (error)
    return (
      <p className="text-sm text-red-500">{error}</p>
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--text-muted)] font-mono">.ddev/config.yaml</span>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" icon={<RefreshCw size={13} />} onClick={load}>
            Reload
          </Button>
          <Button
            size="sm"
            variant="primary"
            icon={<Save size={13} />}
            onClick={handleSave}
            loading={saving}
            disabled={!isDirty}
          >
            Save
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-[var(--border)] overflow-hidden">
        <Editor
          value={content}
          onValueChange={setContent}
          highlight={(code) => Prism.highlight(code, Prism.languages.yaml, "yaml")}
          padding={16}
          style={{
            fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, monospace",
            fontSize: 12,
            lineHeight: 1.5,
            backgroundColor: "rgb(30, 30, 46)",
            color: "#e2e8f0",
            minHeight: "400px",
          }}
          textareaClassName="config-editor-textarea"
        />
      </div>

      {isDirty && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Unsaved changes — restart the project after saving for changes to take effect.
        </p>
      )}
    </div>
  );
}
