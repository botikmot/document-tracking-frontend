"use client";

import { useEffect, useState } from "react";

import { api } from "@/lib/axios";

import { Building2, Pencil, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { Switch } from "@/components/ui/switch";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Office, OfficeUserAssignment } from "@/types/office";

interface Props {
  onSuccess: () => void;
  office?: Office;
}

interface OrganizationUnit {
  id: string;
  name: string;
  type: string;
}

/* interface UserOption {
  id: string;
  employeeId: string | null;
  firstName: string;
  lastName: string;
  email: string;
} */

export default function OfficeDialog({ onSuccess, office }: Props) {
  const isEdit = !!office;

  const [open, setOpen] = useState(false);

  const [organizations, setOrganizations] = useState<OrganizationUnit[]>([]);

  const [officeUsers, setOfficeUsers] = useState<OfficeUserAssignment[]>([]);

  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    officeCode: office?.officeCode || "",
    officeName: office?.officeName || "",
    organizationUnitId: office?.organizationUnitId || "",
    category: office?.category || "REGULAR",
    description: office?.description || "",
    officeHeadUserId:
      office?.users?.find((item) => item.isOfficeHead)?.userId || "",
    isAllowedTransactionsPage: office?.isAllowedTransactionsPage ?? false,
  });

  /*
   |--------------------------------------------------------------------------
   | FETCH ORGANIZATIONS
   |--------------------------------------------------------------------------
   */

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [organizationResponse] = await Promise.all([
          api.get<OrganizationUnit[]>("/organization-units"),
          //api.get<UserOption[]>("/users/options"),
        ]);

        setOrganizations(organizationResponse.data);
      } catch (error) {
        console.error("Failed to load office form options:", error);
      }
    };

    void loadOptions();
  }, []);

  /*
   |--------------------------------------------------------------------------
   | SUBMIT
   |--------------------------------------------------------------------------
   */

  const handleSubmit = async () => {
    try {
      setLoading(true);

      const payload = {
        ...formData,
        officeHeadUserId: formData.officeHeadUserId || null,
      };

      if (isEdit) {
        await api.patch(`/offices/${office.id}`, payload);
      } else {
        await api.post("/offices", payload);
      }

      onSuccess();
      setOpen(false);

      if (!isEdit) {
        setFormData({
          officeCode: "",
          officeName: "",
          organizationUnitId: "",
          category: "REGULAR",
          description: "",
          officeHeadUserId: "",
          isAllowedTransactionsPage: false,
        });
      }
    } catch (error) {
      console.error("Failed to save office:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDialogOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);

    if (!nextOpen) return;

    // A newly created office has no assigned users yet.
    if (!office?.id) {
      setOfficeUsers([]);

      setFormData((prev) => ({
        ...prev,
        officeHeadUserId: "",
      }));

      return;
    }

    // Fetch only users assigned to this specific office.
    void (async () => {
      try {
        const response = await api.get<Office>(`/offices/${office.id}`);

        const assignedUsers = response.data.users ?? [];

        setOfficeUsers(assignedUsers);

        // Automatically select the existing Office Head.
        setFormData((prev) => ({
          ...prev,
          officeHeadUserId:
            assignedUsers.find((item) => item.isOfficeHead)?.userId ?? "",
        }));
      } catch (error) {
        console.error("Failed to fetch assigned office users:", error);
      }
    })();
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="ghost" className="w-full justify-start">
            <Pencil className="mr-2 h-4 w-4" />
            Edit Office
          </Button>
        ) : (
          <Button className="gap-2">
            <Building2 className="size-4" />
            Add Office
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Update Office" : "Create Office"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* OFFICE CODE */}

          <div className="space-y-2">
            <Label>Office Code</Label>

            <Input
              placeholder="e.g. PENRO-ADN-Records"
              value={formData.officeCode}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  officeCode: e.target.value,
                })
              }
            />
          </div>

          {/* OFFICE NAME */}

          <div className="space-y-2">
            <Label>Office Name</Label>

            <Input
              placeholder="Enter office name"
              value={formData.officeName}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  officeName: e.target.value,
                })
              }
            />
          </div>

          {/* ORGANIZATION */}

          <div className="space-y-2">
            <Label>Organization Unit</Label>

            <select
              className="w-full rounded-md border bg-background px-3 py-2"
              value={formData.organizationUnitId}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  organizationUnitId: e.target.value,
                })
              }
            >
              <option value="">Select organization</option>

              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name} ({organization.type})
                </option>
              ))}
            </select>
          </div>

          {/* OFFICE HEAD */}

          <div className="space-y-2">
            <Label>Office Head</Label>

            <select
              className="w-full rounded-md border bg-background px-3 py-2"
              value={formData.officeHeadUserId}
              disabled={!isEdit || officeUsers.length === 0}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  officeHeadUserId: e.target.value,
                })
              }
            >
              <option value="">No Office Head Assigned</option>

              {officeUsers.map((item) => (
                <option key={item.userId} value={item.userId}>
                  {item.user.firstName} {item.user.lastName}
                  {item.user.employeeId ? ` (${item.user.employeeId})` : ""}
                </option>
              ))}
            </select>

            <p className="text-xs text-muted-foreground">
              {officeUsers.length > 0
                ? `${officeUsers.length} assigned user(s) available.`
                : isEdit
                  ? "No users are assigned to this office yet."
                  : "Create the office and assign users first before selecting its head."}
            </p>
          </div>

          <div className="flex items-center justify-between rounded-xl border p-4">
            <div className="space-y-1">
              <Label>Allow Transactions Page</Label>
              <p className="text-xs text-muted-foreground">
                Allow users assigned to this office to access Transactions.
              </p>
            </div>

            <Switch
              checked={formData.isAllowedTransactionsPage}
              onCheckedChange={(checked) =>
                setFormData({
                  ...formData,
                  isAllowedTransactionsPage: checked,
                })
              }
            />
          </div>

          {/* CATEGORY */}

          <div className="space-y-2">
            <Label>Office Category</Label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setFormData({
                    ...formData,
                    category: "REGULAR",
                  })
                }
                className={`rounded-xl border p-4 text-left transition ${
                  formData.category === "REGULAR"
                    ? "border-primary bg-primary/5"
                    : ""
                }`}
              >
                <Building2 className="mb-2 size-5" />

                <p className="font-medium">Regular Office</p>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFormData({
                    ...formData,
                    category: "RECORDS",
                  })
                }
                className={`rounded-xl border p-4 text-left transition ${
                  formData.category === "RECORDS"
                    ? "border-primary bg-primary/5"
                    : ""
                }`}
              >
                <Shield className="mb-2 size-5" />

                <p className="font-medium">Records Office</p>
              </button>
            </div>
          </div>

          {/* DESCRIPTION */}

          <div className="space-y-2">
            <Label>Description</Label>

            <textarea
              className="min-h-[100px] w-full rounded-md border bg-background px-3 py-2"
              value={formData.description}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  description: e.target.value,
                })
              }
            />
          </div>

          {/* SUBMIT */}

          <Button className="w-full" onClick={handleSubmit} disabled={loading}>
            {loading
              ? isEdit
                ? "Updating Office..."
                : "Creating Office..."
              : isEdit
                ? "Update Office"
                : "Create Office"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
