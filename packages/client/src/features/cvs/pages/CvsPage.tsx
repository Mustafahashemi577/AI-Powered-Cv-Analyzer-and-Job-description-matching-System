import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/useDebounce";
import { isAxiosError } from "axios";
import { Plus, Search } from "lucide-react";
import type { ChangeEvent } from "react";
import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import type { Cv, CvFilters } from "../api/cvs.api";
import { getCvDownloadLink, getCvLink } from "../api/cvs.api";
import CvCard from "../components/CvCard";
import { useCvs, useDeleteCv, useUploadCv } from "../hooks/useCvs";

const MAX_CV_SIZE = 5 * 1024 * 1024; // 5 MB, the same limit as the server

// Turns an upload error into a message for the user
function getUploadError(error: unknown) {
  if (isAxiosError<{ message?: string }>(error)) {
    if (error.response?.status === 413) {
      return "The file must be 5 MB or smaller.";
    }
    if (error.response?.status === 400) {
      // The server explains what is wrong with the file
      return error.response.data?.message ?? "This file cannot be used.";
    }
  }
  return "Could not upload the CV. Please try again.";
}

export default function CvsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [type, setType] = useState<CvFilters["type"]>("");
  const [message, setMessage] = useState(""); // error text for the user
  // The CV the user is about to delete. While it is set, the dialog is open.
  const [cvToDelete, setCvToDelete] = useState<Cv | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // The search is sent 300 ms after the user stops typing
  const debouncedSearch = useDebounce(search);
  const hasFilters = debouncedSearch !== "" || type !== "";

  const {
    data: cvs,
    isLoading,
    isError,
  } = useCvs({
    search: debouncedSearch,
    type,
  });
  const upload = useUploadCv();
  const remove = useDeleteCv();

  // Runs when the user picks a file
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // so the same file can be picked again later
    if (!file) return;

    setMessage("");

    // Quick checks in the browser. The server checks again.
    if (!/\.(pdf|docx)$/i.test(file.name)) {
      setMessage("Please choose a PDF or DOCX file.");
      return;
    }
    if (file.size > MAX_CV_SIZE) {
      setMessage("The file must be 5 MB or smaller.");
      return;
    }

    upload.mutate(file, {
      onError: (error) => setMessage(getUploadError(error)),
    });
  };

  const handleView = async (cv: Cv) => {
    setMessage("");
    // Open the tab right away (browsers only allow this straight from a click),
    // then point it to the file once we have the link
    const tab = window.open("", "_blank");
    try {
      const url = await getCvLink(cv.id);
      if (tab) {
        tab.location.href = url;
      } else {
        setMessage("Your browser blocked the new tab. Please allow pop-ups.");
      }
    } catch {
      tab?.close();
      setMessage("Could not open the CV. Please try again.");
    }
  };

  // Goes to the Analyze page with this CV already chosen
  const handleAnalyze = (cv: Cv) => {
    navigate(`/analyze?cvId=${cv.id}`);
  };

  const handleDownload = async (cv: Cv) => {
    setMessage("");
    try {
      // The link tells the browser to save the file, so this page stays open
      window.location.assign(await getCvDownloadLink(cv.id));
    } catch {
      setMessage("Could not download the CV. Please try again.");
    }
  };

  // The user confirmed in the dialog: delete the CV
  const confirmDelete = () => {
    if (!cvToDelete) return;

    setMessage("");
    remove.mutate(cvToDelete.id, {
      onSuccess: () => setCvToDelete(null),
      onError: () => {
        setCvToDelete(null);
        setMessage("Could not delete the CV. Please try again.");
      },
    });
  };

  return (
    <div>
      {/* Title and upload button */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Library</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">My CVs</h1>
          <p className="mt-1 text-muted-foreground">
            All CVs you&apos;ve uploaded and their latest scores.
          </p>
        </div>

        <input
          ref={fileInput}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={handleFileChange}
        />
        <Button
          disabled={upload.isPending}
          onClick={() => fileInput.current?.click()}
        >
          <Plus aria-hidden />
          {upload.isPending ? "Uploading…" : "Upload CV"}
        </Button>
      </div>

      {/* Search and filter */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            className="pl-9"
            placeholder="Search by file name"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          aria-label="Filter by type"
          value={type}
          onChange={(event) => setType(event.target.value as CvFilters["type"])}
          className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-44"
        >
          <option value="">All types</option>
          <option value="PDF">PDF</option>
          <option value="DOCX">DOCX</option>
        </select>
      </div>

      {message && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {message}
        </p>
      )}

      {/* The CVs */}
      {isLoading && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Loading your CVs…
        </p>
      )}
      {isError && (
        <p className="mt-10 text-center text-sm text-destructive">
          Could not load your CVs. Please refresh the page.
        </p>
      )}
      {cvs && cvs.length === 0 && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          {hasFilters
            ? "No CVs match your search."
            : "You haven't uploaded a CV yet. Click Upload CV to start."}
        </p>
      )}
      {cvs && cvs.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cvs.map((cv) => (
            <CvCard
              key={cv.id}
              cv={cv}
              onView={handleView}
              onAnalyze={handleAnalyze}
              onDownload={handleDownload}
              onDelete={setCvToDelete}
            />
          ))}
        </div>
      )}

      {/* Asks for confirmation before deleting */}
      <ConfirmDialog
        open={cvToDelete !== null}
        title="Delete this CV?"
        description={`${cvToDelete?.fileName ?? "This CV"} and the text we extracted from it will be deleted permanently. This cannot be undone.`}
        isLoading={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setCvToDelete(null)}
      />
    </div>
  );
}
