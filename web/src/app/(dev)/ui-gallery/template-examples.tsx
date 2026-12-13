"use client";
// Owner WP: P4-11
/** Gallery entries for the page templates, each with sample data and working interactions. */
import {
  CheckIcon,
  PackageOpenIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  UndoIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";

import { DataTable, type DataTableColumn } from "@/components/grocy/data-table";
import { DateField } from "@/components/grocy/date-picker";
import {
  CheckboxField,
  GrocyForm,
  NumberField,
  SelectField,
  SubmitButton,
  TextField,
  TextareaField,
  useGrocyForm,
} from "@/components/grocy/form";
import {
  BookingPage,
  DetailPage,
  EditFooter,
  EditPage,
  EditSection,
  EmptyState,
  FilterBar,
  JournalPage,
  JournalPager,
  ListPage,
  OverviewPage,
  SearchFilter,
  SelectFilter,
  SettingNumber,
  SettingSelect,
  SettingSwitch,
  SettingText,
  SettingsGroup,
  SettingsPage,
  StatusSummary,
  STATUS_ROW_CLASS,
  SwitchFilter,
  UNDONE_ROW_CLASS,
  showBookingToast,
  useJournalUndo,
  type StatusTone,
} from "@/components/grocy/page-templates";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { GallerySection } from "./gallery-section";

export const TEMPLATE_SECTIONS = [
  ["list-page", "ListPage"],
  ["edit-page", "EditPage"],
  ["overview-page", "OverviewPage"],
  ["booking-page", "BookingPage"],
  ["journal-page", "JournalPage"],
  ["settings-page", "SettingsPage"],
  ["detail-page", "DetailPage"],
] as const;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------- ListPage + EditPage (dialog)

interface Location {
  id: number;
  name: string;
  description: string;
  is_freezer: number;
  active: number;
}

const LOCATIONS: Location[] = [
  { id: 1, name: "Fridge", description: "Kitchen fridge", is_freezer: 0, active: 1 },
  { id: 2, name: "Pantry", description: "", is_freezer: 0, active: 1 },
  { id: 3, name: "Freezer", description: "Basement", is_freezer: 1, active: 1 },
  { id: 4, name: "Old shelf", description: "Not used any more", is_freezer: 0, active: 0 },
];

const locationSchema = z.object({
  name: z.string().trim().min(1, "A name is required"),
  description: z.string(),
  is_freezer: z.number(),
});
type LocationValues = z.infer<typeof locationSchema>;

function LocationForm({
  initial,
  onSaved,
  cancelHref,
  idPrefix,
}: {
  /** Field ids must be unique in the document: a dialog form sits on top of another page. */
  idPrefix: string;
  initial?: Location;
  onSaved: (values: LocationValues) => void;
  cancelHref?: string;
}) {
  const form = useGrocyForm<LocationValues>({
    schema: locationSchema,
    defaultValues: {
      name: initial?.name ?? "",
      description: initial?.description ?? "",
      is_freezer: initial?.is_freezer ?? 0,
    },
  });
  return (
    <GrocyForm
      form={form}
      initialFocus="name"
      guardUnsavedChanges={false}
      onSubmit={async (values) => {
        await wait(400);
        onSaved(values);
      }}
      className="grid gap-4"
    >
      <EditSection>
        <TextField<LocationValues> id={`${idPrefix}-name`} name="name" label="Name" required />
        <TextareaField<LocationValues>
          id={`${idPrefix}-description`}
          name="description"
          label="Description"
        />
        <CheckboxField<LocationValues>
          id={`${idPrefix}-is_freezer`}
          name="is_freezer"
          label="Is freezer"
          numeric
          hint="When moving products from/to a freezer location, the products due date is automatically adjusted according to the product settings"
        />
      </EditSection>
      <EditFooter cancelHref={cancelHref}>
        <SubmitButton>Save</SubmitButton>
      </EditFooter>
    </GrocyForm>
  );
}

const locationColumns: DataTableColumn<Location>[] = [
  { id: "name", header: "Name", accessor: (row) => row.name, mobilePriority: 1 },
  {
    id: "description",
    header: "Description",
    accessor: (row) => row.description,
    mobilePriority: 2,
  },
  {
    id: "is_freezer",
    header: "Is freezer",
    accessor: (row) => row.is_freezer,
    cell: (row) => (row.is_freezer ? <CheckIcon aria-label="Yes" className="size-4" /> : null),
    searchable: false,
  },
];

function ListPageExample() {
  const confirm = useConfirm();
  const [rows, setRows] = useState(LOCATIONS);
  const [search, setSearch] = useState("");
  const [showDisabled, setShowDisabled] = useState(false);
  const [editing, setEditing] = useState<Location | "new" | null>(null);
  const data = useMemo(
    () => (showDisabled ? rows : rows.filter((row) => row.active === 1)),
    [rows, showDisabled],
  );
  return (
    <>
      <ListPage
        title="Locations"
        primaryAction={{ label: "Add", icon: <PlusIcon />, onSelect: () => setEditing("new") }}
        filters={
          <FilterBar
            onClear={
              search || showDisabled
                ? () => {
                    setSearch("");
                    setShowDisabled(false);
                  }
                : undefined
            }
          >
            <SearchFilter value={search} onChange={setSearch} />
            <SwitchFilter label="Show disabled" checked={showDisabled} onChange={setShowDisabled} />
          </FilterBar>
        }
      >
        <DataTable
          tableId="gallery-locations-table"
          label="Locations"
          data={data}
          columns={locationColumns}
          getRowId={(row) => String(row.id)}
          search={search}
          maxHeight={null}
          rowClassName={(row) => (row.active ? undefined : STATUS_ROW_CLASS.muted)}
          emptyState={
            <EmptyState
              title="No locations yet"
              action={{ label: "Add", icon: <PlusIcon />, onSelect: () => setEditing("new") }}
            />
          }
          rowActions={(row) => [
            {
              label: "Edit this item",
              icon: <PencilIcon />,
              inline: true,
              onSelect: () => setEditing(row),
            },
            {
              label: "Delete this item",
              icon: <TrashIcon />,
              destructive: true,
              onSelect: async () => {
                const ok = await confirm({
                  title: `Are you sure you want to delete location "${row.name}"?`,
                  destructive: true,
                });
                if (ok) setRows((current) => current.filter((item) => item.id !== row.id));
              },
            },
          ]}
        />
      </ListPage>
      <EditPage
        mode="dialog"
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing === "new" ? "Create location" : "Edit location"}
      >
        {editing !== null ? (
          <LocationForm
            idPrefix="location-dialog"
            key={editing === "new" ? "new" : editing.id}
            initial={editing === "new" ? undefined : editing}
            onSaved={(values) => {
              setRows((current) =>
                editing === "new"
                  ? [
                      ...current,
                      { id: Math.max(0, ...current.map((r) => r.id)) + 1, active: 1, ...values },
                    ]
                  : current.map((item) => (item.id === editing.id ? { ...item, ...values } : item)),
              );
              setEditing(null);
            }}
          />
        ) : null}
      </EditPage>
    </>
  );
}

function EditPageExample() {
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <EditPage title="Edit location">
      <LocationForm
        idPrefix="location-page"
        initial={LOCATIONS[0]}
        cancelHref="#edit-page"
        onSaved={(values) => setSaved(values.name)}
      />
      {saved ? (
        <p className="text-sm text-muted-foreground">Saved “{saved}” (gallery only).</p>
      ) : null}
    </EditPage>
  );
}

// ---------------------------------------------------------------- OverviewPage

interface StockRow {
  id: number;
  product: string;
  group: string;
  amount: number;
  unit: string;
  due: string;
  status: "expired" | "overdue" | "due" | "below_min" | "ok";
}

const STOCK: StockRow[] = [
  {
    id: 1,
    product: "Milk",
    group: "Dairy",
    amount: 2,
    unit: "Packs",
    due: "2026-12-10",
    status: "expired",
  },
  {
    id: 2,
    product: "Yogurt",
    group: "Dairy",
    amount: 4,
    unit: "Cups",
    due: "2026-12-12",
    status: "overdue",
  },
  {
    id: 3,
    product: "Bread",
    group: "Bakery",
    amount: 1,
    unit: "Loaf",
    due: "2026-12-15",
    status: "due",
  },
  {
    id: 4,
    product: "Coffee",
    group: "Staples",
    amount: 0,
    unit: "Packs",
    due: "",
    status: "below_min",
  },
  {
    id: 5,
    product: "Rice",
    group: "Staples",
    amount: 3,
    unit: "Packs",
    due: "2027-06-01",
    status: "ok",
  },
  {
    id: 6,
    product: "Apples",
    group: "Fruit",
    amount: 6,
    unit: "Pieces",
    due: "2026-12-20",
    status: "ok",
  },
];

const STOCK_TONE: Record<StockRow["status"], StatusTone | null> = {
  expired: "destructive",
  overdue: "destructive",
  due: "warning",
  below_min: "info",
  ok: null,
};

const STATUS_LABEL: Record<StockRow["status"], string> = {
  expired: "expired",
  overdue: "overdue",
  due: "due soon",
  below_min: "below min. stock amount",
  ok: "",
};

const stockColumns: DataTableColumn<StockRow>[] = [
  { id: "product", header: "Product", accessor: (row) => row.product, mobilePriority: 1 },
  { id: "group", header: "Product group", accessor: (row) => row.group, allowGrouping: true },
  {
    id: "amount",
    header: "Amount",
    accessor: (row) => row.amount,
    cell: (row) => `${row.amount} ${row.unit}`,
    align: "end",
    mobilePriority: 2,
  },
  {
    id: "due",
    header: "Next due date",
    accessor: (row) => row.due,
    cell: (row) => (
      <span className="inline-flex flex-wrap items-center gap-1">
        {row.due}
        {row.status !== "ok" ? <Badge variant="outline">{STATUS_LABEL[row.status]}</Badge> : null}
      </span>
    ),
    mobilePriority: 3,
  },
];

function OverviewPageExample() {
  const [status, setStatus] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("");
  const count = (s: StockRow["status"]) => STOCK.filter((row) => row.status === s).length;
  const data = useMemo(
    () =>
      STOCK.filter(
        (row) =>
          (status === null || row.status === status) && (group === "" || row.group === group),
      ),
    [status, group],
  );
  return (
    <OverviewPage
      title="Stock overview"
      description="6 Products with a total value of 42.00 in stock"
      summary={
        <StatusSummary
          value={status}
          onChange={setStatus}
          items={[
            { id: "due", label: STATUS_LABEL.due, count: count("due"), tone: "warning" },
            {
              id: "overdue",
              label: STATUS_LABEL.overdue,
              count: count("overdue"),
              tone: "destructive",
            },
            {
              id: "expired",
              label: STATUS_LABEL.expired,
              count: count("expired"),
              tone: "destructive",
            },
            {
              id: "below_min",
              label: STATUS_LABEL.below_min,
              count: count("below_min"),
              tone: "info",
            },
          ]}
        />
      }
      filters={
        <FilterBar>
          <SearchFilter value={search} onChange={setSearch} />
          <SelectFilter
            label="Product group"
            value={group}
            onChange={setGroup}
            options={["Bakery", "Dairy", "Fruit", "Staples"].map((g) => ({ value: g, label: g }))}
          />
        </FilterBar>
      }
    >
      <DataTable
        tableId="gallery-stock-table"
        label="Stock overview"
        data={data}
        columns={stockColumns}
        getRowId={(row) => String(row.id)}
        search={search}
        maxHeight={null}
        rowClassName={(row) => {
          const tone = STOCK_TONE[row.status];
          return tone ? STATUS_ROW_CLASS[tone] : undefined;
        }}
        rowActions={(row) => [
          {
            label: `Consume 1 ${row.unit} of ${row.product}`,
            icon: <UndoIcon className="-scale-x-100" />,
            inline: true,
            disabled: row.amount === 0,
            onSelect: () =>
              showBookingToast({
                message: `Removed 1 ${row.unit} of ${row.product} from stock`,
                onUndo: () => wait(200),
              }),
          },
          {
            label: `Mark 1 ${row.unit} of ${row.product} as open`,
            icon: <PackageOpenIcon />,
            inline: true,
            disabled: row.amount === 0,
            onSelect: () =>
              showBookingToast({
                message: `Marked 1 ${row.unit} of ${row.product} as opened`,
                onUndo: () => wait(200),
              }),
          },
        ]}
      />
    </OverviewPage>
  );
}

// ---------------------------------------------------------------- BookingPage

const PRODUCTS = [
  { value: 1, label: "Milk", unit: "Pack", stock: 2, location: "Fridge", lastPrice: 1.19 },
  { value: 2, label: "Bread", unit: "Loaf", stock: 1, location: "Pantry", lastPrice: 2.49 },
  { value: 3, label: "Coffee", unit: "Pack", stock: 0, location: "Pantry", lastPrice: 6.99 },
];

const purchaseSchema = z.object({
  product_id: z
    .number({ error: "A product is required" })
    .nullable()
    .refine((v): boolean => v !== null, "A product is required"),
  amount: z.number().nullable(),
  best_before_date: z.string(),
  price: z.number().nullable(),
});
type PurchaseValues = z.infer<typeof purchaseSchema>;

const PURCHASE_DEFAULTS: PurchaseValues = {
  product_id: null,
  amount: 1,
  best_before_date: "",
  price: null,
};

function BookingPageExample() {
  const form = useGrocyForm<PurchaseValues>({
    schema: purchaseSchema,
    defaultValues: PURCHASE_DEFAULTS,
  });
  const productId = form.watch("product_id");
  const product = PRODUCTS.find((p) => p.value === productId);
  return (
    <BookingPage
      title="Purchase"
      sideCardTitle="Product overview"
      sideCard={
        product ? (
          <Card>
            <CardHeader>
              <CardTitle>{product.label}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-1 text-sm">
              <p>
                <strong>Stock amount:</strong> {product.stock} {product.unit}
              </p>
              <p>
                <strong>Default location:</strong> {product.location}
              </p>
              <p>
                <strong>Last price:</strong> {product.lastPrice.toFixed(2)}
              </p>
            </CardContent>
          </Card>
        ) : null
      }
    >
      <GrocyForm
        form={form}
        initialFocus="product_id"
        guardUnsavedChanges={false}
        className="grid gap-4"
        onSubmit={async (values) => {
          await wait(300);
          const picked = PRODUCTS.find((p) => p.value === values.product_id);
          showBookingToast({
            message: `Added ${values.amount ?? 1} ${picked?.unit ?? ""} of ${picked?.label ?? ""} to stock`,
            onUndo: () => wait(300),
          });
          form.reset(PURCHASE_DEFAULTS);
        }}
      >
        <SelectField<PurchaseValues>
          name="product_id"
          label="Product"
          required
          options={PRODUCTS.map(({ value, label }) => ({ value, label }))}
          emptyOption=""
          hint="The product picker (P4-04) goes here; it holds focus after each booking"
        />
        <NumberField<PurchaseValues>
          name="amount"
          label="Amount"
          kind="amount"
          unit={product?.unit}
          min={0}
          notEqual={0}
        />
        <DateField<PurchaseValues> name="best_before_date" label="Due date" />
        <NumberField<PurchaseValues> name="price" label="Price" kind="price" required={false} />
        <div>
          <SubmitButton>OK</SubmitButton>
        </div>
      </GrocyForm>
    </BookingPage>
  );
}

// ---------------------------------------------------------------- JournalPage

interface JournalRow {
  id: number;
  product: string;
  amount: number;
  type: "purchase" | "consume" | "transfer_from";
  time: string;
  user: string;
  undone: number;
}

const TRANSACTION_LABEL: Record<JournalRow["type"], string> = {
  purchase: "Purchase",
  consume: "Consume",
  transfer_from: "Transfer",
};

const JOURNAL: JournalRow[] = Array.from({ length: 23 }, (_, index) => ({
  id: 100 - index,
  product: PRODUCTS[index % PRODUCTS.length]!.label,
  amount: (index % 3) + 1,
  type: (["purchase", "consume", "transfer_from"] as const)[index % 3]!,
  time: `2026-12-${String(12 - Math.floor(index / 3)).padStart(2, "0")} 1${index % 10}:00:00`,
  user: index % 4 === 0 ? "demo" : "admin",
  undone: index === 2 ? 1 : 0,
}));

const PAGE_SIZE = 8;

const journalColumns: DataTableColumn<JournalRow>[] = [
  {
    id: "product",
    header: "Product",
    accessor: (row) => row.product,
    cell: (row) => (
      <span>
        {row.product}
        {row.undone ? <span className="ml-2 text-xs no-underline">(Undone)</span> : null}
      </span>
    ),
    mobilePriority: 1,
  },
  {
    id: "amount",
    header: "Amount",
    accessor: (row) => row.amount,
    align: "end",
    mobilePriority: 2,
  },
  { id: "time", header: "Transaction time", accessor: (row) => row.time, mobilePriority: 3 },
  {
    id: "type",
    header: "Transaction type",
    accessor: (row) => TRANSACTION_LABEL[row.type],
    allowGrouping: true,
  },
  { id: "user", header: "Done by", accessor: (row) => row.user },
];

function JournalPageExample() {
  const undo = useJournalUndo();
  const [rows, setRows] = useState(JOURNAL);
  const [range, setRange] = useState("6");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const filtered = useMemo(
    () => rows.filter((row) => type === "" || row.type === type),
    [rows, type],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const data = useMemo(
    () => filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE),
    [filtered, current],
  );
  return (
    <JournalPage
      title="Stock journal"
      filters={
        <FilterBar>
          <SelectFilter
            label="Date range"
            value={range}
            onChange={setRange}
            allLabel="All"
            options={[
              { value: "1", label: "1 month" },
              { value: "6", label: "6 months" },
              { value: "12", label: "1 year" },
            ]}
          />
          <SelectFilter
            label="Transaction type"
            value={type}
            onChange={(next) => {
              setType(next);
              setPage(1);
            }}
            options={Object.entries(TRANSACTION_LABEL).map(([value, label]) => ({ value, label }))}
          />
        </FilterBar>
      }
      pager={
        <JournalPager
          page={current}
          pageCount={pageCount}
          onPageChange={setPage}
          totalItems={filtered.length}
        />
      }
    >
      <DataTable
        tableId="gallery-journal-table"
        label="Stock journal"
        data={data}
        columns={journalColumns}
        getRowId={(row) => String(row.id)}
        maxHeight={null}
        defaultSort={[{ id: "time", desc: true }]}
        rowClassName={(row) => (row.undone ? UNDONE_ROW_CLASS : undefined)}
        rowActions={(row) => [
          {
            label: "Undo transaction",
            icon: <UndoIcon />,
            inline: true,
            disabled: row.undone === 1,
            onSelect: () =>
              void undo({
                run: () => wait(300),
                onDone: () =>
                  setRows((all) =>
                    all.map((item) => (item.id === row.id ? { ...item, undone: 1 } : item)),
                  ),
              }),
          },
        ]}
      />
    </JournalPage>
  );
}

// ---------------------------------------------------------------- SettingsPage

function SettingsPageExample() {
  return (
    <SettingsPage title="Stock settings">
      <SettingsGroup title="Presets for new products">
        <SettingSelect
          settingKey="product_presets_location_id"
          label="Location"
          emptyLabel=" "
          options={LOCATIONS.map((l) => ({ value: String(l.id), label: l.name }))}
        />
        <SettingNumber
          settingKey="product_presets_default_due_days"
          label="Default due days"
          min={-1}
          hint="-1 means that this product will be never overdue"
        />
      </SettingsGroup>
      <SettingsGroup title="Stock overview">
        <SettingNumber settingKey="stock_due_soon_days" label="Due soon days" min={1} unit="days" />
        <SettingSwitch
          settingKey="show_icon_on_stock_overview_page_when_product_is_on_shopping_list"
          label="Show an icon if the product is already on the shopping list"
        />
      </SettingsGroup>
      <SettingsGroup title="Purchase">
        <SettingText
          settingKey="ui_gallery_demo_text"
          label="Free text (gallery only)"
          hint="Saved while typing (debounced) and on blur"
        />
      </SettingsGroup>
    </SettingsPage>
  );
}

// ---------------------------------------------------------------- DetailPage

const RECIPES = [
  { id: 1, name: "Pancakes", servings: 4, description: "Mix, rest 10 minutes, fry in butter." },
  { id: 2, name: "Tomato soup", servings: 2, description: "Roast the tomatoes, blend, season." },
  { id: 3, name: "Fried rice", servings: 3, description: "Use rice from yesterday." },
];

function DetailPageExample() {
  const [selected, setSelected] = useState<number | null>(null);
  const recipe = RECIPES.find((r) => r.id === selected) ?? null;
  return (
    <DetailPage
      title="Recipes"
      onBack={() => setSelected(null)}
      emptyDetail="Select a recipe to see it here"
      list={
        <DataTable
          tableId="gallery-recipes-table"
          label="Recipes"
          data={RECIPES}
          columns={[
            {
              id: "name",
              header: "Name",
              accessor: (row) => row.name,
              cell: (row) => (
                <button
                  type="button"
                  className="text-left font-medium text-primary underline-offset-4 hover:underline"
                  aria-current={row.id === selected ? "true" : undefined}
                  onClick={() => setSelected(row.id)}
                >
                  {row.name}
                </button>
              ),
              mobilePriority: 1,
            },
            {
              id: "servings",
              header: "Servings",
              accessor: (row) => row.servings,
              align: "end",
              mobilePriority: 2,
            },
          ]}
          getRowId={(row) => String(row.id)}
          maxHeight={null}
          rowClassName={(row) => (row.id === selected ? "bg-muted" : undefined)}
        />
      }
      detail={
        recipe ? (
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>{recipe.name}</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm">
              <p>Servings: {recipe.servings}</p>
              <p>{recipe.description}</p>
            </CardContent>
          </Card>
        ) : null
      }
    />
  );
}

export function TemplateExamples() {
  return (
    <div className="grid gap-10">
      <GallerySection
        id="list-page"
        title="ListPage"
        description="Add opens the EditPage in dialog mode; Delete asks through the confirm service."
      >
        <ListPageExample />
      </GallerySection>
      <GallerySection
        id="edit-page"
        title="EditPage"
        description="Page mode: max 720 px, sections as cards, Save/Cancel footer sticky on mobile."
      >
        <EditPageExample />
      </GallerySection>
      <GallerySection
        id="overview-page"
        title="OverviewPage"
        description="Status chips filter the table; row quick actions show the booking toast with Undo."
      >
        <OverviewPageExample />
      </GallerySection>
      <GallerySection
        id="booking-page"
        title="BookingPage"
        description="Pick a product: the side card appears (collapsible on mobile). OK shows the Undo toast, resets and refocuses the picker."
      >
        <BookingPageExample />
      </GallerySection>
      <GallerySection
        id="journal-page"
        title="JournalPage"
        description="Undo asks for confirmation, then strikes the row through."
      >
        <JournalPageExample />
      </GallerySection>
      <GallerySection
        id="settings-page"
        title="SettingsPage"
        description="Auto-save with the Saving…/Saved indicator (kept in memory in the gallery)."
      >
        <SettingsPageExample />
      </GallerySection>
      <GallerySection
        id="detail-page"
        title="DetailPage"
        description="List and detail side by side on ≥ lg; one at a time below."
      >
        <DetailPageExample />
      </GallerySection>
    </div>
  );
}
