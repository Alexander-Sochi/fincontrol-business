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
import { ContractorFormField, ContractorFormSelect } from "@/components/Forms/ContractorForms/ContractorForms";
import { ContractorDataModifyState } from "@/types/types";

const EMPTY_VALUE = "—";

// Keeps long values compact inside table cells.
const truncateText = (text: string | undefined | null, maxLength: number = 30): string => {
  if (!text) return "";
  if (text.length > maxLength) {
    return text.substring(0, maxLength) + "...";
  }
  return text;
};

interface ContractorsTableProps {
  data: ContractorDataModifyState[];
  isLoading?: null | boolean;
  onDeleteContractor: (id: string) => void;
  onAcceptChangeContractor: (id: string, key: string, value: string | boolean) => void;
  onCancelChangeContractor: () => void;
  isAddedNew: boolean;
  onCancelAddContractor: () => void;
  onAcceptAddContractor: (data: ContractorDataModifyState) => void;
  setAddedNew: (value: boolean) => void;
}

export default function TableContractors({
  data,
  isLoading,
  onDeleteContractor,
  onAcceptChangeContractor,
  onCancelChangeContractor,
  isAddedNew,
  setAddedNew,
  onCancelAddContractor,
  onAcceptAddContractor,
}: ContractorsTableProps) {
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isLongPress, setIsLongPress] = useState(false);
  const [addedData, setAddedData] = useState<ContractorDataModifyState>({
    id: "",
    name: "",
    fullName: "",
    contactPerson: "",
    email: "",
    comment: "",
    inn: "",
    kpp: "",
    ogrn: "",
    juridicalAddress: "",
    withNds: false,
    okved: "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, boolean>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const handleCancel = () => {
    setEditingRowId(null);
    setEditingField(null);
    onCancelChangeContractor();
  };

  const handleAddNewField = (field: string, value: string | boolean) => {
    setAddedData(prev => ({
      ...prev,
      [field]: value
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

    if (!addedData.inn || addedData.inn.length < 10) {
      errors.inn = true;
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
      onAcceptAddContractor(newRecord);
      setAddedData({
        id: "",
        name: "",
        fullName: "",
        contactPerson: "",
        email: "",
        comment: "",
        inn: "",
        kpp: "",
        ogrn: "",
        juridicalAddress: "",
        withNds: false,
        okved: "",
      });
      setFormErrors({});
      setHasUnsavedChanges(false);
      onCancelAddContractor();
    }
  };

  const handleAddCancel = () => {
    setAddedData({
      id: "",
      name: "",
      fullName: "",
      contactPerson: "",
      email: "",
      comment: "",
      inn: "",
      kpp: "",
      ogrn: "",
      juridicalAddress: "",
      withNds: false,
      okved: "",
    });
    setFormErrors({});
    setHasUnsavedChanges(false);
    onCancelAddContractor();
  };

  const columnsHeaders = [
    "Наименование",
    "Полное наименование",
    "Контактное лицо",
    "Email",
    "Комментарий",
    "ИНН",
    "КПП",
    "ОГРН",
    "Юридический адрес",
    "ОКВЭД",
    "Налог",
  ];

  const columns: ColumnDef<ContractorDataModifyState>[] = [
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
                <ContractorFormField
                  id={editingRowId}
                  field="name"
                  initialValue={`${row.original.name}`}
                  onSubmit={onAcceptChangeContractor}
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
                {truncateText(row.original.name) || EMPTY_VALUE}
              </div>
            );
          },
        },
        {
          accessorKey: "fullName",
          header: columnsHeaders[1],
          cell: ({ row }) => {
            const isEditing = editingRowId === row.original.id && editingField === "fullName";
            return isEditing ? (
              <div className="relative w-full h-full">
                <ContractorFormField
                  id={editingRowId}
                  field="fullName"
                  initialValue={`${row.original.fullName}`}
                  onSubmit={onAcceptChangeContractor}
                  onCancel={handleCancel}
                  placeholder={columnsHeaders[1]}
                />
              </div>
            ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "fullName")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "fullName")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {truncateText(row.original.fullName) || EMPTY_VALUE}
              </div>
            );
          },
        },
        {
          accessorKey: "contactPerson",
          header: columnsHeaders[2],
          cell: ({ row }) => {
            const isEditing = editingRowId === row.original.id && editingField === "contactPerson";
            return isEditing ? (
              <div className="relative w-full h-full">
                <ContractorFormField
                  id={editingRowId}
                  field="contactPerson"
                  initialValue={`${row.original.contactPerson}`}
                  onSubmit={onAcceptChangeContractor}
                  onCancel={handleCancel}
                  placeholder={columnsHeaders[2]}
                />
              </div>
            ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "contactPerson")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "contactPerson")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {truncateText(row.original.contactPerson) || EMPTY_VALUE}
              </div>
            );
          },
        },
        {
          accessorKey: "email",
          header: columnsHeaders[3],
          cell: ({ row }) => {
            const isEditing = editingRowId === row.original.id && editingField === "email";
            return isEditing ? (
              <div className="relative w-full h-full">
                <ContractorFormField
                  id={editingRowId}
                  field="email"
                  initialValue={`${row.original.email}`}
                  onSubmit={onAcceptChangeContractor}
                  onCancel={handleCancel}
                  placeholder={columnsHeaders[3]}
                />
              </div>
            ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "email")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "email")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {truncateText(row.original.email) || EMPTY_VALUE}
              </div>
            );
          },
        },
        {
          accessorKey: "comment",
          header: columnsHeaders[4],
          cell: ({ row }) => {
            const isEditing = editingRowId === row.original.id && editingField === "comment";
            return isEditing ? (
              <div className="relative w-full h-full">
                <ContractorFormField
                  id={editingRowId}
                  field="comment"
                  initialValue={row.original.comment || ""}
                  onSubmit={onAcceptChangeContractor}
                  onCancel={handleCancel}
                  placeholder={columnsHeaders[4]}
                />
              </div>
            ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "comment")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "comment")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {truncateText(row.original.comment) || EMPTY_VALUE}
              </div>
            );
          },
        },
        {
          accessorKey: "inn",
          header: columnsHeaders[5],
          cell: ({ row }) => {
            const isEditing = editingRowId === row.original.id && editingField === "inn";
            return isEditing ? (
              <div className="relative w-full h-full">
                <ContractorFormField
                  id={editingRowId}
                  field="inn"
                  initialValue={`${row.original.inn}`}
                  onSubmit={onAcceptChangeContractor}
                  onCancel={handleCancel}
                  placeholder={columnsHeaders[5]}
                />
              </div>
            ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "inn")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "inn")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {truncateText(row.original.inn) || EMPTY_VALUE}
              </div>
            );
          },
        },
        {
          accessorKey: "kpp",
          header: columnsHeaders[6],
          cell: ({ row }) => {
            const isEditing = editingRowId === row.original.id && editingField === "kpp";
            return isEditing ? (
              <div className="relative w-full h-full">
                <ContractorFormField
                  id={editingRowId}
                  field="kpp"
                  initialValue={`${row.original.kpp}`}
                  onSubmit={onAcceptChangeContractor}
                  onCancel={handleCancel}
                  placeholder={columnsHeaders[6]}
                />
              </div>
            ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "kpp")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "kpp")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {truncateText(row.original.kpp) || EMPTY_VALUE}
              </div>
            );
          },
        },
        {
          accessorKey: "ogrn",
          header: columnsHeaders[7],
          cell: ({ row }) => {
            const isEditing = editingRowId === row.original.id && editingField === "ogrn";
            return isEditing ? (
              <div className="relative w-full h-full">
                <ContractorFormField
                  id={editingRowId}
                  field="ogrn"
                  initialValue={`${row.original.ogrn}`}
                  onSubmit={onAcceptChangeContractor}
                  onCancel={handleCancel}
                  placeholder={columnsHeaders[7]}
                />
              </div>
            ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "ogrn")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "ogrn")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {truncateText(row.original.ogrn) || EMPTY_VALUE}
              </div>
            );
          },
        },
        {
          accessorKey: "juridicalAddress",
          header: columnsHeaders[8],
          cell: ({ row }) => {
            const isEditing = editingRowId === row.original.id && editingField === "juridicalAddress";
            return isEditing ? (
              <div className="relative w-full h-full">
                <ContractorFormField
                  id={editingRowId}
                  field="juridicalAddress"
                  initialValue={`${row.original.juridicalAddress}`}
                  onSubmit={onAcceptChangeContractor}
                  onCancel={handleCancel}
                  placeholder={columnsHeaders[8]}
                />
              </div>
            ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "juridicalAddress")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "juridicalAddress")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {truncateText(row.original.juridicalAddress) || EMPTY_VALUE}
              </div>
            );
          },
        },
        {
          accessorKey: "okved",
          header: columnsHeaders[9],
          cell: ({ row }) => {
            const isEditing = editingRowId === row.original.id && editingField === "okved";
            return isEditing ? (
              <div className="relative w-full h-full">
                <ContractorFormField
                  id={editingRowId}
                  field="okved"
                  initialValue={`${row.original.okved}`}
                  onSubmit={onAcceptChangeContractor}
                  onCancel={handleCancel}
                  placeholder={columnsHeaders[9]}
                />
              </div>
            ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "okved")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "okved")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {truncateText(row.original.okved) || EMPTY_VALUE}
              </div>
            );
          },
        },
        {
          accessorKey: "withNds",
          header: columnsHeaders[10],
          cell: ({ row }) => {
            const isEditing = editingRowId === row.original.id && editingField === "withNds";
            return isEditing ? (
              <div className="relative w-full h-full">
                <ContractorFormSelect
                  id={editingRowId}
                  initialValue={row.original.withNds}
                  onSubmit={onAcceptChangeContractor}
                  onCancel={handleCancel}
                />
              </div>
            ) : (
              <div 
                className="w-full h-full" 
                onDoubleClick={() => handleDoubleClick(row.original.id, "withNds")}
                onTouchStart={() => handleTouchStartMobile(row.original.id, "withNds")}
                onTouchEnd={handleTouchEndMobile}
                onTouchCancel={handleTouchEndMobile}
              >
                {row.original.withNds ? "Да" : "Нет"}
              </div>
            );
          },
        },
        {
          id: "actions",
          header: "",
          cell: ({ row }) => {
            return (
              <div className="flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    row.original.isEditing = true;
                    onDeleteContractor(row.original.id);
                  }}
                >
                  <Trash className="h-5 w-5"/>
                </Button>
              </div>
            );
          },
        },
      ];

  const table = useReactTable({
    data,
    columns,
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
        {columnsHeaders && (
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
      )}
      {isLoading ? (
        <TableBody>
          <TableRow>
            <TableCell colSpan={columns.length} className="text-center">
              <Loader />
            </TableCell>
          </TableRow>
        </TableBody>
      ) : (
        <TableBody>
          {isAddedNew && (
            <TableRow className="h-[71px]">
              <TableCell>
                <div className="relative w-full">
                  <ContractorFormField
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
                  <ContractorFormField
                    id="new"
                    field="fullName"
                    initialValue={addedData.fullName}
                    onSubmit={(_, __, value) => handleAddNewField("fullName", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[1]}
                    hasError={formErrors.fullName}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <ContractorFormField
                    id="new"
                    field="contactPerson"
                    initialValue={addedData.contactPerson}
                    onSubmit={(_, __, value) => handleAddNewField("contactPerson", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[2]}
                    hasError={formErrors.contactPerson}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <ContractorFormField
                    id="new"
                    field="email"
                    initialValue={addedData.email}
                    onSubmit={(_, __, value) => handleAddNewField("email", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[3]}
                    hasError={formErrors.email}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <ContractorFormField
                    id="new"
                    field="comment"
                    initialValue={addedData.comment}
                    onSubmit={(_, __, value) => handleAddNewField("comment", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[4]}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <ContractorFormField
                    id="new"
                    field="inn"
                    initialValue={addedData.inn}
                    onSubmit={(_, __, value) => handleAddNewField("inn", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[5]}
                    hasError={formErrors.inn}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <ContractorFormField
                    id="new"
                    field="kpp"
                    initialValue={addedData.kpp}
                    onSubmit={(_, __, value) => handleAddNewField("kpp", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[6]}
                    hasError={formErrors.kpp}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <ContractorFormField
                    id="new"
                    field="ogrn"
                    initialValue={addedData.ogrn}
                    onSubmit={(_, __, value) => handleAddNewField("ogrn", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[7]}
                    hasError={formErrors.ogrn}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <ContractorFormField
                    id="new"
                    field="juridicalAddress"
                    initialValue={addedData.juridicalAddress}
                    onSubmit={(_, __, value) => handleAddNewField("juridicalAddress", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[8]}
                    hasError={formErrors.juridicalAddress}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <ContractorFormField
                    id="new"
                    field="okved"
                    initialValue={addedData.okved}
                    onSubmit={(_, __, value) => handleAddNewField("okved", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[9]}
                    hasError={formErrors.okved}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <ContractorFormSelect
                    id="new"
                    initialValue={addedData.withNds}
                    onSubmit={(_, __, value) => handleAddNewField("withNds", value)}
                    onCancel={() => {}}
                  />
                </div>
              </TableCell>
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
        </TableBody>
      )}
    </Table>
  );
} 

