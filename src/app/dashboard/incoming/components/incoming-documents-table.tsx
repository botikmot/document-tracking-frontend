"use client";

import { useState } from "react";

import {
  ArrowRight,
  Building2,
  Clock3,
  FileText,
  Search,
  Inbox,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

import { Button } from "@/components/ui/button";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Input } from "@/components/ui/input";

import { api } from "@/lib/axios";
import { RouteDocumentDialog } from "../../documents/components/route-document-dialog";
import { useNotificationStore } from "@/store/notification.store";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function IncomingDocumentsTable({
  routes,
  loading,
  onRefresh,
  page,
  setPage,
  meta,
  search,
  setSearch,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  routes: any[];
  loading: boolean;
  onRefresh: () => void;
  page: number;
  setPage: (page: number) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  meta: any;
  search: string;
  setSearch: (value: string) => void;
}) {
  const router = useRouter();

  const [receivingId, setReceivingId] = useState<string | null>(null);

  const { markAsRead, notifications } = useNotificationStore();

  const [documentToReceiveId, setDocumentToReceiveId] = useState<string | null>(
    null,
  );

  const getDeadlineInfo = (deadline: string, status?: string) => {
    if (!deadline) {
      return null;
    }

    const now = new Date();

    const deadlineDate = new Date(deadline);

    const diffMs = deadlineDate.getTime() - now.getTime();

    if (diffMs <= 0) {
      if (status?.toUpperCase() === "COMPLETED") {
        return null;
      }

      return {
        text: "Overdue",
        className: "bg-red-100 text-red-700 border-red-200",
      };
    }

    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 24) {
      return {
        text: `${diffHours} hour${diffHours > 1 ? "s" : ""} remaining`,
        className:
          "bg-orange-100 text-orange-700 border-orange-200 animate-pulse",
      };
    }

    if (diffDays <= 3) {
      return {
        text: `${diffDays} day${diffDays > 1 ? "s" : ""} remaining`,
        className: "bg-amber-100 text-amber-700 border-amber-200",
      };
    }

    return {
      text: `${diffDays} days remaining`,
      className: "bg-emerald-100 text-emerald-700 border-emerald-200",
    };
  };

  const handleConfirmReceive = async () => {
    if (!documentToReceiveId) return;

    const documentId = documentToReceiveId;

    try {
      setReceivingId(documentId);

      await api.post(`/documents/${documentId}/receive`);

      // Mark related notification as read
      const notification = notifications.find(
        (n) => n.documentId === documentId,
      );

      if (notification) {
        try {
          await api.patch(`/notifications/${notification.id}/read`);

          markAsRead(notification.id);
        } catch (notificationError) {
          console.error(
            "Failed to mark notification as read:",
            notificationError,
          );
        }
      }

      // Close confirmation dialog
      setDocumentToReceiveId(null);

      // Refresh Incoming list
      onRefresh();

      // Show success toast
      toast.success("Document received successfully!", {
        description: "This document is now available in your Pending page.",
        action: {
          label: "Go to Pending",
          onClick: () => {
            router.push("/dashboard/pending");
          },
        },
        duration: 5000,
      });
    } catch (error) {
      console.error("Failed to receive document:", error);

      toast.error("Failed to receive document.", {
        description: "Please try again or contact your system administrator.",
      });
    } finally {
      setReceivingId(null);
    }
  };

  if (loading) {
    return (
      <Card className="rounded-[32px] border-0 bg-white shadow-xl transition-colors dark:bg-[#102418] dark:shadow-[0_0_30px_rgba(34,197,94,0.10)]">
        <CardContent className="p-16 text-center text-slate-500 dark:text-[#A9C5B6]">
          Loading incoming documents...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden rounded-[32px] border-0 bg-white shadow-xl shadow-green-100/30 transition-colors dark:bg-[#102418] dark:shadow-[0_0_35px_rgba(34,197,94,0.12)]">
      {/* ====================================== */}
      {/* HEADER */}
      {/* ====================================== */}
      <CardHeader className="border-b border-slate-100 pb-6 transition-colors dark:border-[#214234]">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <CardTitle className="text-3xl font-black text-[#102418] dark:text-[#F3F8F3]">
              Incoming Registry
            </CardTitle>

            <p className="mt-2 text-slate-500 dark:text-[#A9C5B6]">
              Receive, monitor, and manage routed documents from connected
              offices.
            </p>
          </div>

          {/* SEARCH */}
          <div className="relative w-full xl:w-[360px]">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 dark:text-[#7FA18E]" />

            <Input
              placeholder="Search incoming documents..."
              className="h-14 rounded-2xl border-0 bg-slate-100 pl-12 shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-green-500 dark:bg-[#173227] dark:text-[#F3F8F3] dark:placeholder:text-[#7FA18E]"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);

                setPage(1);
              }}
            />
          </div>
        </div>
      </CardHeader>

      {/* ====================================== */}
      {/* CONTENT */}
      {/* ====================================== */}
      <CardContent className="space-y-5 p-6">
        {routes.map((route) => {
          const doc = route.document;

          const canRoute = ["DRAFT", "PENDING", "REJECTED"].includes(
            doc.currentStatus?.name,
          );

          const canReceive = doc.currentStatus?.name === "IN_TRANSIT";

          const deadlineInfo = getDeadlineInfo(
            doc.deadline,
            doc.currentStatus?.name,
          );

          return (
            <div
              key={route.id}
              className="group rounded-[30px] border border-slate-100 bg-slate-50/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:bg-white hover:shadow-xl dark:border-[#214234] dark:bg-[#173227] dark:hover:border-green-700 dark:hover:bg-[#102418] dark:hover:shadow-[0_0_30px_rgba(34,197,94,0.15)]"
            >
              <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
                {/* LEFT */}
                <div className="flex items-start gap-5">
                  <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-br from-blue-600 to-cyan-600 text-white shadow-xl transition-all dark:shadow-[0_0_30px_rgba(59,130,246,0.35)]">
                    <FileText className="h-10 w-10" />
                  </div>

                  <div>
                    {/* TITLE */}
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-2xl font-black text-[#102418] dark:text-[#F3F8F3]">
                        {doc.title}
                      </h3>

                      <Badge className="rounded-full bg-blue-100 px-4 py-1 text-blue-700">
                        {doc.documentType?.name}
                      </Badge>

                      {deadlineInfo && (
                        <div
                          className={`rounded-full border px-4 py-1 text-sm font-bold ${deadlineInfo.className}`}
                        >
                          {deadlineInfo.text}
                        </div>
                      )}
                    </div>

                    {/* META */}
                    <div className="mt-4 flex flex-wrap items-center gap-6 text-sm text-slate-500 dark:text-[#A9C5B6]">
                      <div className="rounded-full bg-slate-200 px-4 py-1 font-medium text-slate-700 dark:bg-[#214234] dark:text-[#D7E8DD]">
                        {doc.trackingNumber}
                      </div>

                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4" />

                        {route.fromOffice?.officeName}
                      </div>

                      <div className="flex items-center gap-2">
                        <ArrowRight className="h-4 w-4" />

                        {route.toOffice?.officeName}
                      </div>

                      <div className="flex items-center gap-2">
                        <Clock3 className="h-4 w-4" />
                        Awaiting receiving
                      </div>
                    </div>

                    {/* REMARKS */}
                    {route.remarks && (
                      <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm text-slate-700 transition-colors dark:border-blue-700 dark:bg-blue-900/20 dark:text-[#D7E8DD]">
                        <span className="font-bold text-blue-700 dark:text-blue-300">
                          Remarks:
                        </span>{" "}
                        {route.remarks}
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT */}
                <div className="flex flex-wrap items-center gap-3">
                  <Badge className="rounded-full bg-amber-100 px-5 py-2 text-sm font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                    FOR RECEIVING
                  </Badge>

                  {canRoute && (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <RouteDocumentDialog
                        documentId={doc.id}
                        title={route.title}
                        onSuccess={onRefresh}
                      />
                    </div>
                  )}

                  {canReceive && (
                    <Button
                      disabled={receivingId === route.documentId}
                      className="h-12 cursor-pointer rounded-2xl bg-gradient-to-r from-green-600 to-emerald-600 px-6 text-white shadow-lg transition-all hover:from-green-700 hover:to-emerald-700 dark:shadow-[0_0_20px_rgba(34,197,94,0.25)]"
                      onClick={() => {
                        setDocumentToReceiveId(route.documentId);
                      }}
                    >
                      Receive Document
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>

      {/* PAGINATION */}
      <div className="flex items-center justify-between border-t border-slate-100 p-6 transition-colors dark:border-[#214234]">
        <p className="text-sm text-slate-500 dark:text-[#A9C5B6]">
          Page {meta?.page ?? 1} of {meta?.totalPages ?? 1}
        </p>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="dark:border-[#214234] dark:bg-[#173227] dark:text-[#F3F8F3] dark:hover:bg-[#214234]"
          >
            Previous
          </Button>

          <Button
            variant="outline"
            disabled={page >= (meta?.totalPages ?? 1)}
            onClick={() => setPage(page + 1)}
            className="dark:border-[#214234] dark:bg-[#173227] dark:text-[#F3F8F3] dark:hover:bg-[#214234]"
          >
            Next
          </Button>
        </div>
      </div>

      <AlertDialog
        open={Boolean(documentToReceiveId)}
        onOpenChange={(open) => {
          if (!open && !receivingId) {
            setDocumentToReceiveId(null);
          }
        }}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Inbox className="h-5 w-5 text-emerald-600" />
              Receive Document?
            </AlertDialogTitle>

            <AlertDialogDescription>
              Are you sure you want to receive this document? By confirming,
              this document will be officially transferred to your office and
              will become available in your Pending page.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={receivingId !== null}
              className="rounded-xl"
            >
              Cancel
            </AlertDialogCancel>

            <Button
              onClick={() => void handleConfirmReceive()}
              disabled={receivingId !== null}
              className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {receivingId ? "Receiving..." : "Confirm Receive"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
