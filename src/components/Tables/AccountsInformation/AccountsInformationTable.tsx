"use client";
import React, { useState, useRef } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  ColumnDef,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Loader from "@/components/LoaderForTables/Loader";
import { Button } from "@/components/ui/button";
import { Trash, Check, X } from "lucide-react";
import {
  censoredAccountNumber,
  formatCurrency,
} from "@/lib/utils";
import {
  AccountBalanceFormField,
  AccountBalanceFormDate
} from "@/components/Forms/AccountBalanceForms/AccountBalanceForms";
import { AccountInformationsDataModifySate } from "@/types/types";

interface AccountInformationsProps {
  data: AccountInformationsDataModifySate[];
  isLoading?: null | boolean;
  totalBalance: string;
  onDeleteAccount: (id: string) => void;
  onAcceptChangeAccount: (id: string, key: string, value: string | number) => void;
  onCancelChangeAccount: () => void;
  isAddedNew: boolean;
  onCancelAddAccount: () => void;
  onAcceptAddAccount: (data: AccountInformationsDataModifySate) => void;
  setAddedNew: (value: boolean ) => void
}

export default function TableBalances({
  data,
  isLoading,
  totalBalance,
  onDeleteAccount,
  onAcceptChangeAccount,
  onCancelChangeAccount,
  isAddedNew,
  setAddedNew,
  onCancelAddAccount,
  onAcceptAddAccount,
}: AccountInformationsProps) {
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isLongPress, setIsLongPress] = useState(false);
  const [addedData, setAddedData] = useState<AccountInformationsDataModifySate>({
    id: "",
    name: "",
    bankName: "",
    bic: "",
    correspondentAccount: "",
    accountNumber: "",
    balanceDate: new Date().toISOString(),
    remainder: 0,
    isDeleted: false,
    balanceFromDdsReportChangedAt: null,
    lastBalanceChangedAt: null,
  });

  const [formErrors, setFormErrors] = useState<Record<string, boolean>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const handleCancel = () => {
    setEditingRowId(null);
    setEditingField(null);
    onCancelChangeAccount();
  };

  const formatBackendTextValue = (
    value: string | number | null | undefined,
  ) => {
    if (value === null || value === undefined) {
      return "—";
    }

    const normalizedValue = String(value).trim();

    return normalizedValue || "—";
  };

  const formatDdsReportBalance = (
    value: string | number | null | undefined,
  ) => {
    if (value === null || value === undefined) {
      return "—";
    }

    const parsedValue =
      typeof value === "number"
        ? value
        : Number(String(value).replace(",", ".").trim());

    return Number.isFinite(parsedValue)
      ? formatCurrency(parsedValue)
      : formatBackendTextValue(value);
  };

const handleAddNewField = (field: string, value: string | number) => {

  let newValue = value;

  if (field === "accountNumber" || field === "correspondentAccount") {
    newValue = String(value).replace(/\D/g, "");
  }

  setAddedData(prev => ({
    ...prev,
    [field]: newValue
  }));

  setFormErrors(prev => ({
    ...prev,
    [field]: false
  }));

  setHasUnsavedChanges(true);
};

const validateForm = () => {
  const errors: Record<string, boolean> = {};
  let isValid = true;

  if (!addedData.name) {
    errors.name = true;
    isValid = false;
  }

  if (!addedData.bankName) {
    errors.bankName = true;
    isValid = false;
  }

  if (!addedData.bic || addedData.bic.length < 9) {
    errors.bic = true;
    isValid = false;
  }

  if (!addedData.correspondentAccount) {
    errors.correspondentAccount = true;
    isValid = false;
  }

  if (!addedData.accountNumber) {
    errors.accountNumber = true;
    isValid = false;
  }

  if (!addedData.balanceDate) {
    errors.balanceDate = true;
    isValid = false;
  }

  if (addedData.remainder < 0) {
    errors.remainder = true;
    isValid = false;
  }

  setFormErrors(errors);
  return isValid;
};

  const handleAddSubmit = () => {
    setAddedNew(true);
    if (validateForm()) {
      const tempId = `TEMP_ID-${Date.now()}`;
      const newRecord = {
        ...addedData,
        id: tempId,
        isDeleted: false,
      };
      onAcceptAddAccount(newRecord);
      setAddedData({
        id: "",
        name: "",
        bankName: "",
        bic: "",
        correspondentAccount: "",
        accountNumber: "",
        balanceDate: new Date().toISOString(),
        remainder: 0,
        isDeleted: false,
        balanceFromDdsReportChangedAt: null,
        lastBalanceChangedAt: null,
      });
      setFormErrors({});
      setHasUnsavedChanges(false);
      onCancelAddAccount();
    }
  };

  const handleAddCancel = () => {
    setAddedData({
      id: "",
      name: "",
      bankName: "",
      bic: "",
      correspondentAccount: "",
      accountNumber: "",
      balanceDate: new Date().toISOString(),
      remainder: 0,
      isDeleted: false,
      balanceFromDdsReportChangedAt: null,
      lastBalanceChangedAt: null,
    });
    setFormErrors({});
    setHasUnsavedChanges(false);
    onCancelAddAccount();
  };

  const columnsHeaders = ["Наименование", "Корр. счет", "Номер счета", "БИК", "Банк", "Дата", "Остаток"];

  const columns: ColumnDef<AccountInformationsDataModifySate>[] = [
          {
            accessorKey: "id",
            header: "ID",
            enableHiding: true,
          },
          {
            accessorKey: "name",
            header: columnsHeaders[0],
            cell: ({ row }) => {
              const isEditing = editingRowId === row.original.id && editingField === "name";
              return isEditing ? (
                <div className="relative w-full h-full">
                  <AccountBalanceFormField
                    id={editingRowId}
                    field={editingField}
                    initialValue={`${row.original.name}`}
                    onSubmit={onAcceptChangeAccount}
                    onCancel={handleCancel}
                    placeholder={columnsHeaders[0]}
                  />
                </div>
              ) : (
                <div 
                  className="w-full h-full" 
                  onDoubleClick={() => handleDoubleClick(row.original.id, "name")}
                  onTouchStart={() => handleTouchStartMobile(row.original.id, "name")}
                  onTouchEnd={handleTouchEndMobile}
                  onTouchCancel={handleTouchEndMobile}
                >
                  {row.original.name || "—"}
                </div>
              );
            },
          },
          {
            accessorKey: "correspondentAccount",
            header: columnsHeaders[1],
            cell: ({ row }) => {
              const isEditing = editingRowId === row.original.id && editingField === "correspondentAccount";
              return isEditing ? (
              <div className="relative w-full h-full">
                <AccountBalanceFormField
                id={editingRowId}
                field={editingField}
                initialValue={`${row.original.correspondentAccount}`}
                onSubmit={onAcceptChangeAccount}
                onCancel={handleCancel}
                placeholder={columnsHeaders[1]}
                />
              </div>
              ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "correspondentAccount")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "correspondentAccount")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {`${censoredAccountNumber(row.original.correspondentAccount)}` || "—"}
              </div>
              );
            },
          },
          {
            accessorKey: "accountNumber",
            header: columnsHeaders[2],
            cell: ({ row }) => {
              const isEditing = editingRowId === row.original.id && editingField === "accountNumber";
              return isEditing ? (
                <div className="relative w-full h-full">
                <AccountBalanceFormField
                id={editingRowId}
                field={editingField}
                initialValue={`${row.original.accountNumber}`}
                onSubmit={onAcceptChangeAccount}
                onCancel={handleCancel}
                placeholder={columnsHeaders[2]}
                />
              </div>
              ) : (
              <div 
                className="w-full h-full flex items-center min-h-[40px]" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "accountNumber")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "accountNumber")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {`${censoredAccountNumber(row.original.accountNumber)}` || "—"}
              </div>
              );
            }
          },
          {
            accessorKey: "bic",
            header: columnsHeaders[3],
            cell: ({ row }) => {
              const isEditing = editingRowId === row.original.id && editingField === "bic";
              return isEditing ? (
                <div className="relative w-full h-full">
                <AccountBalanceFormField
                id={editingRowId}
                field={editingField}
                initialValue={`${row.original.bic || ""}`}
                onSubmit={onAcceptChangeAccount}
                onCancel={handleCancel}
                placeholder={columnsHeaders[3]}
                />
              </div>
              ) : (
              <div 
                className="w-full h-full flex items-center min-h-[40px]" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "bic")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "bic")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {row.original.bic || "—"}
              </div>
              );
            }
          },
          {
            accessorKey: "bankName",
            header: columnsHeaders[4],
            cell: ({ row }) => {
              const isEditing = editingRowId === row.original.id && editingField === "bankName";
              return isEditing ? (
                <div className="relative w-full h-full">
                <AccountBalanceFormField
                id={editingRowId}
                field={editingField}
                initialValue={`${row.original.bankName}`}
                onSubmit={onAcceptChangeAccount}
                onCancel={handleCancel}
                placeholder={columnsHeaders[4]}
                />
              </div>
              ) : (
                <div 
                  className="w-full h-full" 
                  onDoubleClick={() => handleDoubleClick(row.original.id, "bankName")}
                  onTouchStart={() => handleTouchStartMobile(row.original.id, "bankName")}
                  onTouchEnd={handleTouchEndMobile}
                  onTouchCancel={handleTouchEndMobile}
                >
                  {row.original.bankName || "—"}
                </div>
              );
            },
          },
          {
            accessorKey: "balanceDate",
            header: columnsHeaders[5],
            cell: ({ row }) => {
              const date = new Date(row.original.balanceDate);
              const day = String(date.getUTCDate()).padStart(2, '0');
              const month = String(date.getUTCMonth() + 1).padStart(2, '0');
              const year = String(date.getUTCFullYear()).slice(-2);
              const isEditing = editingRowId === row.original.id && editingField === "balanceDate";
              return isEditing ? (
              <div className="relative w-full h-full">
                <AccountBalanceFormDate
                id={editingRowId}
                initialValue={row.original.balanceDate}
                onSubmit={onAcceptChangeAccount}
                onCancel={handleCancel}
                />
              </div>
              ) : (
                <div 
                  className="w-full h-full" 
                  onDoubleClick={() => handleDoubleClick(row.original.id, "balanceDate")}
                  onTouchStart={() => handleTouchStartMobile(row.original.id, "balanceDate")}
                  onTouchEnd={handleTouchEndMobile}
                  onTouchCancel={handleTouchEndMobile}
                >
                  {`${day}.${month}.${year}`}
                </div>
              );
            },
          },
          {
            accessorKey: "remainder",
            header: columnsHeaders[6],
            cell: ({ row }) => {
              const isEditing = editingRowId === row.original.id && editingField === "remainder";
              return isEditing ? (
              <div className="relative w-full h-full">
                <AccountBalanceFormField
                id={editingRowId}
                field={editingField}
                initialValue={row.original.remainder}
                onSubmit={onAcceptChangeAccount}
                onCancel={handleCancel}
                placeholder={columnsHeaders[6]}
                />
                </div>
              ) : (
              <div 
                className="w-full h-full flex items-center min-h-[40px]" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "remainder")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "remainder")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {row.original.remainder !== null && row.original.remainder !== undefined 
                  ? formatCurrency(row.original.remainder) 
                  : "—"}
              </div>
              );
            }
          },
          {
            accessorKey: "lastBalanceChangedAt",
            header: () => (
              <span className="block min-w-[180px] whitespace-normal leading-5">
                Дата изм. баланса из ДДС
              </span>
            ),
            cell: ({ row }) => (
              <div className="min-w-[180px]">
                {formatBackendTextValue(row.original.lastBalanceChangedAt)}
              </div>
            ),
          },
          {
            accessorKey: "balanceFromDdsReportChangedAt",
            header: () => (
              <span className="block min-w-[190px] whitespace-normal leading-5">
                Дата изм. текущего баланса
              </span>
            ),
            cell: ({ row }) => (
              <div className="min-w-[190px]">
                {formatDdsReportBalance(
                  row.original.balanceFromDdsReportChangedAt
                )}
              </div>
            ),
          },
          {
            id: 'actions',
            header: '',
            cell: ({ row }) => {
              return (
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      row.original.isEditing = true;
                      onDeleteAccount(row.original.id);
                    }}
                  >
                    <Trash className="h-5 w-5"/>
                  </Button>
                </div>
              );
            },
          },
        ];

  const normalizedColumns = columns.map((column) => {
    if (
      "accessorKey" in column &&
      column.accessorKey === "balanceFromDdsReportChangedAt"
    ) {
      return {
        ...column,
        header: () => (
          <span className="block min-w-[190px] whitespace-normal leading-5">
            Баланс счета из отчета ДДС
          </span>
        ),
      };
    }

    return column;
  });

  const table = useReactTable({
    data,
    columns: normalizedColumns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: {
      columnVisibility: {
        id: false,
      },
    },
  });

  const handleLongPressStartMobile = (rowId: string, field: string) => {
    longPressTimeoutRef.current = setTimeout(() => {
      setIsLongPress(true);
      setEditingRowId(rowId);
      setEditingField(field);
    }, 500);
  };

  const handleLongPressEndMobile = () => {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
    setIsLongPress(false);
  };

  const handleTouchStartMobile = (rowId: string, field: string) => {
    handleLongPressStartMobile(rowId, field);
  };

  const handleTouchEndMobile = () => {
    handleLongPressEndMobile();
  };

  const handleDoubleClick = (rowId: string, field: string) => {
    if (!isLongPress) {
      setEditingRowId(rowId);
      setEditingField(field);
    }
  };


  return (
    <Table className="text-sm sm:text-base">
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
      {isLoading ? (
        <TableBody>
          <TableRow>
            <TableCell colSpan={columns.length} className="text-center">
              <Loader />
            </TableCell>
          </TableRow>
        </TableBody>
      ) : (
        <TableBody className="">
          {isAddedNew && (
            <TableRow className="h-[71px]">
              <TableCell>
                <div className="relative w-full">
                  <AccountBalanceFormField
                    id="new"
                    field="name"
                    initialValue={addedData.name}
                    onSubmit={(_, __, value) => handleAddNewField("name", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[0]}
                    hasError={formErrors.name}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <AccountBalanceFormField
                    id="new"
                    field="correspondentAccount"
                    initialValue={addedData.correspondentAccount}
                    onSubmit={(_, __, value) => handleAddNewField("correspondentAccount", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[1]}
                    hasError={formErrors.correspondentAccount}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <AccountBalanceFormField
                    id="new"
                    field="accountNumber"
                    initialValue={addedData.accountNumber}
                    onSubmit={(_, __, value) => handleAddNewField("accountNumber", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[2]}
                    hasError={formErrors.accountNumber}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <AccountBalanceFormField
                    id="new"
                    field="bic"
                    initialValue={addedData.bic}
                    onSubmit={(_, __, value) => handleAddNewField("bic", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[3]}
                    hasError={formErrors.bic}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <AccountBalanceFormField
                    id="new"
                    field="bankName"
                    initialValue={addedData.bankName}
                    onSubmit={(_, __, value) => handleAddNewField("bankName", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[4]}
                    hasError={formErrors.bankName}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full min-w-[90px]">
                  <AccountBalanceFormDate
                    id="new"
                    initialValue={addedData.balanceDate ? String(new Date()) : addedData.balanceDate}
                    onSubmit={(_, __, value) => {
                      const newDate = new Date(value);
                      newDate.setDate(newDate.getDate() + 1);
                      const fixDate = newDate.toISOString();
                      handleAddNewField("balanceDate", fixDate);
                    }}
                    onCancel={() => {}}
                    fixMode={true}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <AccountBalanceFormField
                    id="new"
                    field="remainder"
                    initialValue={addedData.remainder}
                    onSubmit={(_, __, value) => handleAddNewField("remainder", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[6]}
                    hasError={formErrors.remainder}
                  />
                </div>
              </TableCell>
              <TableCell className="text-slate-400">—</TableCell>
              <TableCell className="text-slate-400">—</TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleAddSubmit}
                    disabled={!hasUnsavedChanges}
                    className={!hasUnsavedChanges ? 'opacity-50' : ''}
                  >
                    <Check className="h-5 w-5"/>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleAddCancel}
                  >
                    <X className="h-5 w-5"/>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          )}
          {data.length ? (
            table.getRowModel().rows.map((row, i) => (
              <TableRow
                key={row.id}
                className={`${i % 2 === 0 ? "bg-slate-50" : "bg-slate-100"} h-[71px] border-y-2 border-white`}
              >
                {row.getVisibleCells().map((cell, ind) => (
                  <TableCell
                    key={cell.id}
                    className={`${ind === 0 ? "rounded-l-xl pl-6" : ""} ${ind === row.getVisibleCells().length - 1 ? "rounded-r-xl" : ""}`}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : !isAddedNew && (
            <TableRow>
              <TableCell colSpan={columns.length} className="text-center">
                Нет данных
              </TableCell>
            </TableRow>
          )}
          <TableRow className="h-[50px] border-y-2 border-white">
            <TableCell colSpan={columns.length} className="text-start rounded-l-xl pl-6">
              Общий остаток: {totalBalance}
            </TableCell>
          </TableRow>
        </TableBody>
      )}
    </Table>
  );
}
