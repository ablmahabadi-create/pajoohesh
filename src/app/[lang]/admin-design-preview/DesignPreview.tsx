"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/admin/metronic/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/admin/metronic/ui/card";
import { Badge } from "@/components/admin/metronic/ui/badge";
import { Avatar, AvatarFallback } from "@/components/admin/metronic/ui/avatar";
import { Input } from "@/components/admin/metronic/ui/input";
import { Textarea } from "@/components/admin/metronic/ui/textarea";
import { Label } from "@/components/admin/metronic/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/admin/metronic/ui/select";
import { Checkbox } from "@/components/admin/metronic/ui/checkbox";
import { Switch } from "@/components/admin/metronic/ui/switch";
import { Separator } from "@/components/admin/metronic/ui/separator";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";
import { Alert, AlertContent, AlertDescription, AlertTitle } from "@/components/admin/metronic/ui/alert";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/admin/metronic/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/admin/metronic/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/admin/metronic/ui/alert-dialog";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/admin/metronic/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/admin/metronic/ui/tooltip";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/admin/metronic/ui/breadcrumb";
import { ScrollArea } from "@/components/admin/metronic/ui/scroll-area";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/admin/metronic/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/metronic/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/admin/metronic/ui/tabs";
import { Progress } from "@/components/admin/metronic/ui/progress";
import { Toaster } from "@/components/admin/metronic/ui/sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/admin/metronic/ui/accordion";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/admin/metronic/ui/collapsible";
import { Kbd } from "@/components/admin/metronic/ui/kbd";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem } from "@/components/admin/metronic/ui/pagination";
import { RadioGroup, RadioGroupItem } from "@/components/admin/metronic/ui/radio-group";
import { Slider } from "@/components/admin/metronic/ui/slider";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@/components/admin/metronic/ui/stepper";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/metronic/ui/table";
import { Toggle } from "@/components/admin/metronic/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/admin/metronic/ui/toggle-group";
import { Calendar } from "@/components/admin/metronic/calendar/calendar";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartStyle, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/admin/metronic/charts/chart";
import { FileUpload } from "@/components/admin/metronic/forms/file-upload";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/admin/metronic/forms/form";
import { useForm } from "react-hook-form";
import { Line, LineChart, Bar, BarChart, Area, AreaChart, Pie, PieChart, Cell, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";
import { useReactTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel, getPaginationRowModel, flexRender, createColumnHelper } from "@tanstack/react-table";
import { useCopyToClipboard } from "@/hooks/admin/use-copy-to-clipboard";
import type { DateRange } from "react-day-picker";
import { DataGridTableRowSelect, DataGridTableRowSelectAll } from "@/components/admin/metronic/data-grid/data-grid-table";
import { DataGridColumnHeader } from "@/components/admin/metronic/data-grid/data-grid-column-header";
import { DataGridColumnVisibility } from "@/components/admin/metronic/data-grid/data-grid-column-visibility";
import { AdminDataTable } from "@/components/admin/patterns/data-table";
import { PageIntro } from "@/components/admin/patterns/page-intro";
import { KpiCard } from "@/components/admin/patterns/kpi-card";
import { StatusBadge } from "@/components/admin/patterns/status-badge";
import { EmptyState } from "@/components/admin/patterns/empty-state";
import { ErrorState } from "@/components/admin/patterns/error-state";
import { BulkActionBar } from "@/components/admin/patterns/bulk-action-bar";
import { ConfirmDialog } from "@/components/admin/patterns/confirm-dialog";
import { Activity, ClipboardList, Inbox, Users } from "lucide-react";

type Theme = "light" | "dark";
type Direction = "rtl" | "ltr";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      style={{
        display: "grid",
        gap: "12px",
        padding: "20px",
        borderRadius: "12px",
        border: "1px solid var(--border)",
        background: "var(--card)",
        color: "var(--card-foreground)",
      }}
    >
      <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 700, display: "block" }}>{title}</h2>
      {children}
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>{children}</div>;
}

export function DesignPreview({ lang }: { lang: "fa" | "en" }) {
  const [theme, setTheme] = React.useState<Theme>("light");
  const [dir, setDir] = React.useState<Direction>(lang === "fa" ? "rtl" : "ltr");
  const [checked, setChecked] = React.useState(true);
  const [switchOn, setSwitchOn] = React.useState(true);
  const [sliderValue, setSliderValue] = React.useState([40]);
  const [radioValue, setRadioValue] = React.useState('editor');
  const [toggleValue, setToggleValue] = React.useState('list');
  const [calendarDate, setCalendarDate] = React.useState<Date | undefined>(new Date());
  const [calendarRange, setCalendarRange] = React.useState<DateRange | undefined>();
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  const form = useForm<{ name: string; role: string }>({ defaultValues: { name: '', role: 'editor' } });

  type Row = { id: string; name: string; role: string };
  const en = lang === "en";
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [dataGridEmpty, setDataGridEmpty] = React.useState(false);
  const dataGridData: Row[] = dataGridEmpty
    ? []
    : [
        { id: '1', name: 'Alice', role: 'Editor' },
        { id: '2', name: 'Bob', role: 'Reviewer' },
        { id: '3', name: 'Charlie', role: 'Admin' },
        { id: '4', name: 'Diana', role: 'Support' },
        { id: '5', name: 'Eve', role: 'Editor' },
        { id: '6', name: 'Frank', role: 'Reviewer' },
      ];
  const columnHelper = createColumnHelper<Row>();
  const dataGridColumns = [
    columnHelper.display({
      id: 'select',
      header: ({ table }) => <DataGridTableRowSelectAll />,
      cell: ({ row }) => <DataGridTableRowSelect row={row} />,
      enableSorting: false,
      enableHiding: false,
    }),
    columnHelper.accessor('name', {
      header: ({ column }) => <DataGridColumnHeader title="Name" column={column} visibility />,
      meta: { headerTitle: 'Name' },
    }),
    columnHelper.accessor('role', {
      header: ({ column }) => <DataGridColumnHeader title="Role" column={column} visibility />,
      meta: { headerTitle: 'Role' },
    }),
  ];
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: dataGridData,
    columns: dataGridColumns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableRowSelection: true,
    initialState: { pagination: { pageSize: 3 } },
  });

  return (
    <div
      data-gitira-admin=""
      data-admin-theme={theme}
      lang={lang}
      dir={dir}
      style={{
        minHeight: "100dvh",
        padding: "20px",
        background: "var(--background)",
        color: "var(--foreground)",
        fontFamily: "var(--admin-font-sans)",
      }}
    >
      <Toaster theme={theme} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center", marginBottom: "16px" }}>
        <strong style={{ fontSize: "18px" }}>Gitira admin design system preview</strong>
        <Button
          data-testid="toggle-theme"
          variant="outline"
          size="sm"
          onClick={() => setTheme((value) => (value === "light" ? "dark" : "light"))}
        >
          Theme: {theme}
        </Button>
        <Button
          data-testid="toggle-dir"
          variant="outline"
          size="sm"
          onClick={() => setDir((value) => (value === "rtl" ? "ltr" : "rtl"))}
        >
          Direction: {dir}
        </Button>
        <Button data-testid="toast-button" variant="secondary" size="sm" onClick={() => toast.success("اعلان آزمایشی / Test toast")}>
          Show toast
        </Button>
      </div>

      <div style={{ display: "grid", gap: "16px", gridTemplateColumns: "repeat(auto-fit, minmax(min(290px, 100%), 1fr))" }}>
        <Section title="Breadcrumb">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href={`/${lang}/admin`}>Admin</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Dashboard</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </Section>

        <Section title="Buttons">
          <Row>
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="dashed">Dashed</Button>
            <Button variant="dim">Dim</Button>
          </Row>
          <Row>
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Button disabled>Disabled</Button>
          </Row>
        </Section>

        <Section title="Inputs">
          <div style={{ display: "grid", gap: "12px" }}>
            <div style={{ display: "grid", gap: "6px" }}>
              <Label htmlFor="preview-name">Name</Label>
              <Input id="preview-name" data-testid="input-name" placeholder="Type a name" />
            </div>
            <div style={{ display: "grid", gap: "6px" }}>
              <Label htmlFor="preview-error">Error state</Label>
              <Input id="preview-error" aria-invalid="true" defaultValue="Invalid value" data-testid="input-error" />
            </div>
            <div style={{ display: "grid", gap: "6px" }}>
              <Label htmlFor="preview-textarea">Notes</Label>
              <Textarea id="preview-textarea" placeholder="Write a note" />
            </div>
            <div style={{ display: "grid", gap: "6px" }}>
              <Label>Role</Label>
              <Select defaultValue="editor">
                <SelectTrigger aria-label="Role">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="reviewer">Reviewer</SelectItem>
                  <SelectItem value="support">Support</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Section>

        <Section title="Checkbox & Switch">
          <Row>
            <Checkbox checked={checked} onCheckedChange={(value) => setChecked(value === true)} aria-label="Checkbox demo" />
            <span>Checked: {String(checked)}</span>
            <Switch checked={switchOn} onCheckedChange={setSwitchOn} aria-label="Switch demo" />
            <span>Switch: {String(switchOn)}</span>
          </Row>
        </Section>

        <Section title="Card, Badge, Avatar">
          <Card>
            <CardHeader>
              <CardTitle>Research opportunity</CardTitle>
              <CardDescription>Metronic card with Gitira tokens</CardDescription>
            </CardHeader>
            <CardContent style={{ display: "grid", gap: "10px" }}>
              <Row>
                <Badge variant="primary">Primary</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="success">Success</Badge>
                <Badge variant="warning">Warning</Badge>
                <Badge variant="info">Info</Badge>
                <Badge variant="destructive">Danger</Badge>
              </Row>
              <Row>
                <Avatar>
                  <AvatarFallback>G</AvatarFallback>
                </Avatar>
                <Separator orientation="vertical" />
                <Progress value={60} aria-label="Progress" />
              </Row>
            </CardContent>
            <CardFooter>
              <Button size="sm">Action</Button>
            </CardFooter>
          </Card>
        </Section>

        <Section title="Skeleton & Alert">
          <div style={{ display: "grid", gap: "8px" }}>
            <Skeleton style={{ height: "16px", width: "70%" }} />
            <Skeleton style={{ height: "16px", width: "45%" }} />
          </div>
          <Alert variant="primary" appearance="solid">
            <AlertContent>
              <AlertTitle>Primary alert</AlertTitle>
              <AlertDescription>Solid primary appearance.</AlertDescription>
            </AlertContent>
          </Alert>
          <Alert variant="warning" appearance="light" icon="warning">
            <AlertContent>
              <AlertTitle>Warning alert</AlertTitle>
              <AlertDescription>Light warning appearance.</AlertDescription>
            </AlertContent>
          </Alert>
        </Section>

        <Section title="Tabs">
          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
            </TabsList>
            <TabsContent value="overview"><p>Overview content</p></TabsContent>
            <TabsContent value="details"><p>Details content</p></TabsContent>
            <TabsContent value="activity"><p>Activity content</p></TabsContent>
          </Tabs>
        </Section>

        <Section title="Dropdown & Popover & Tooltip">
          <Row>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">Open dropdown</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>Edit</DropdownMenuItem>
                <DropdownMenuItem>Duplicate</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">Open popover</Button>
              </PopoverTrigger>
              <PopoverContent>Popover content</PopoverContent>
            </Popover>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline">Hover tooltip</Button>
              </TooltipTrigger>
              <TooltipContent>Tooltip content</TooltipContent>
            </Tooltip>
          </Row>
        </Section>

        <Section title="Dialog & Alert Dialog & Sheet">
          <Row>
            <Dialog>
              <DialogTrigger asChild>
                <Button>Open dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Dialog title</DialogTitle>
                  <DialogDescription>Dialog body rendered in the admin portal.</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button>Confirm</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">Open alert dialog</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete item?</AlertDialogTitle>
                  <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline">Open sheet</Button>
              </SheetTrigger>
              <SheetContent side="right">
                <SheetHeader>
                  <SheetTitle>Sheet title</SheetTitle>
                  <SheetDescription>Sheet description</SheetDescription>
                </SheetHeader>
                <SheetBody>
                  <p>Sheet content</p>
                </SheetBody>
              </SheetContent>
            </Sheet>
          </Row>
        </Section>

        <Section title="Command & Scroll Area">
          <Command>
            <CommandInput placeholder="Search..." />
            <CommandList>
              <CommandEmpty>No results.</CommandEmpty>
              <CommandGroup heading="Pages">
                <CommandItem>Dashboard</CommandItem>
                <CommandItem>Users</CommandItem>
                <CommandItem>Content</CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
          <ScrollArea style={{ height: "120px", border: "1px solid var(--border)", borderRadius: "8px", padding: "8px" }}>
            <div style={{ display: "grid", gap: "6px" }}>
              {Array.from({ length: 12 }, (_, index) => (
                <div key={index}>Row {index + 1}</div>
              ))}
            </div>
          </ScrollArea>
        </Section>

        <Section title="Accordion & Collapsible">
          <Accordion type="single" collapsible defaultValue="item-1">
            <AccordionItem value="item-1">
              <AccordionTrigger>Section 1</AccordionTrigger>
              <AccordionContent>Content for section 1.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger>Section 2</AccordionTrigger>
              <AccordionContent>Content for section 2.</AccordionContent>
            </AccordionItem>
          </Accordion>
          <Collapsible>
            <CollapsibleTrigger asChild>
              <Button variant="outline" size="sm">Toggle collapsible</Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <p style={{ marginTop: "8px" }}>Collapsible content revealed.</p>
            </CollapsibleContent>
          </Collapsible>
        </Section>

        <Section title="Kbd & Pagination">
          <Row>
            <Kbd>Ctrl</Kbd>
            <span>+</span>
            <Kbd>K</Kbd>
          </Row>
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <Button variant="outline" size="sm">Prev</Button>
              </PaginationItem>
              <PaginationItem>
                <Button variant="primary" size="sm">1</Button>
              </PaginationItem>
              <PaginationItem>
                <Button variant="outline" size="sm">2</Button>
              </PaginationItem>
              <PaginationItem>
                <PaginationEllipsis />
              </PaginationItem>
              <PaginationItem>
                <Button variant="outline" size="sm">Next</Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </Section>

        <Section title="RadioGroup & Slider & Toggle">
          <RadioGroup value={radioValue} onValueChange={setRadioValue}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <RadioGroupItem value="editor" id="r-editor" />
              <Label htmlFor="r-editor">Editor</Label>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <RadioGroupItem value="reviewer" id="r-reviewer" />
              <Label htmlFor="r-reviewer">Reviewer</Label>
            </div>
          </RadioGroup>
          <Slider value={sliderValue} onValueChange={setSliderValue} max={100} step={1} aria-label="Slider demo" />
          <Row>
            <Toggle pressed={toggleValue === 'list'} onPressedChange={() => setToggleValue('list')} aria-label="List view">
              List
            </Toggle>
            <Toggle pressed={toggleValue === 'grid'} onPressedChange={() => setToggleValue('grid')} aria-label="Grid view">
              Grid
            </Toggle>
          </Row>
          <ToggleGroup type="single" value={toggleValue} onValueChange={(v) => v && setToggleValue(v)}>
            <ToggleGroupItem value="list">List</ToggleGroupItem>
            <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
          </ToggleGroup>
        </Section>

        <Section title="Stepper">
          <Stepper defaultValue={1}>
            <StepperNav>
              <StepperItem step={1}>
                <StepperTrigger>
                  <StepperIndicator>1</StepperIndicator>
                  <StepperTitle>Step 1</StepperTitle>
                </StepperTrigger>
                <StepperSeparator />
              </StepperItem>
              <StepperItem step={2}>
                <StepperTrigger>
                  <StepperIndicator>2</StepperIndicator>
                  <StepperTitle>Step 2</StepperTitle>
                </StepperTrigger>
                <StepperSeparator />
              </StepperItem>
              <StepperItem step={3}>
                <StepperTrigger>
                  <StepperIndicator>3</StepperIndicator>
                  <StepperTitle>Step 3</StepperTitle>
                </StepperTrigger>
              </StepperItem>
            </StepperNav>
            <StepperPanel>
              <StepperContent value={1}>Step 1 content</StepperContent>
              <StepperContent value={2}>Step 2 content</StepperContent>
              <StepperContent value={3}>Step 3 content</StepperContent>
            </StepperPanel>
          </Stepper>
        </Section>

        <Section title="Table">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Alice</TableCell>
                <TableCell>Editor</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Bob</TableCell>
                <TableCell>Reviewer</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Section>

        <Section title="Calendar">
          <div style={{ display: 'grid', gap: '12px' }}>
            <div>
              <p style={{ fontSize: '12px', marginBottom: '4px' }}>Single Date</p>
              <Calendar mode="single" selected={calendarDate} onSelect={setCalendarDate} />
            </div>
            <div>
              <p style={{ fontSize: '12px', marginBottom: '4px' }}>Date Range</p>
              <Calendar mode="range" selected={calendarRange} onSelect={setCalendarRange} numberOfMonths={2} />
            </div>
            <div>
              <p style={{ fontSize: '12px', marginBottom: '4px' }}>Disabled Dates (past)</p>
              <Calendar mode="single" disabled={{ before: new Date() }} />
            </div>
          </div>
        </Section>

        <Section title="Chart">
          <div style={{ display: 'grid', gap: '12px' }}>
            <div>
              <p style={{ fontSize: '12px', marginBottom: '4px' }}>Line Chart</p>
              <ChartContainer config={{ value: { label: 'Value', color: 'var(--chart-1, #2563eb)' } } satisfies ChartConfig} className="h-[200px] w-full">
                <LineChart data={[{ x: 'a', value: 10 }, { x: 'b', value: 22 }, { x: 'c', value: 14 }]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="x" />
                  <YAxis />
                  <Line dataKey="value" stroke="var(--color-value)" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                </LineChart>
              </ChartContainer>
            </div>
            <div>
              <p style={{ fontSize: '12px', marginBottom: '4px' }}>Bar Chart</p>
              <ChartContainer config={{ value: { label: 'Value', color: 'var(--chart-2, #16a34a)' } } satisfies ChartConfig} className="h-[200px] w-full">
                <BarChart data={[{ x: 'a', value: 10 }, { x: 'b', value: 22 }, { x: 'c', value: 14 }]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="x" />
                  <YAxis />
                  <Bar dataKey="value" fill="var(--color-value)" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                </BarChart>
              </ChartContainer>
            </div>
            <div>
              <p style={{ fontSize: '12px', marginBottom: '4px' }}>Area Chart</p>
              <ChartContainer config={{ value: { label: 'Value', color: 'var(--chart-3, #9333ea)' } } satisfies ChartConfig} className="h-[200px] w-full">
                <AreaChart data={[{ x: 'a', value: 10 }, { x: 'b', value: 22 }, { x: 'c', value: 14 }]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="x" />
                  <YAxis />
                  <Area dataKey="value" stroke="var(--color-value)" fill="var(--color-value)" fillOpacity={0.3} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                </AreaChart>
              </ChartContainer>
            </div>
            <div>
              <p style={{ fontSize: '12px', marginBottom: '4px' }}>Pie / Donut Chart</p>
              <ChartContainer config={{ a: { label: 'A', color: '#2563eb' }, b: { label: 'B', color: '#16a34a' }, c: { label: 'C', color: '#9333ea' } } satisfies ChartConfig} className="h-[200px] w-full">
                <PieChart>
                  <Pie data={[{ name: 'a', value: 10 }, { name: 'b', value: 22 }, { name: 'c', value: 14 }]} dataKey="value" nameKey="name" innerRadius={40} outerRadius={70}>
                    <Cell fill="#2563eb" />
                    <Cell fill="#16a34a" />
                    <Cell fill="#9333ea" />
                  </Pie>
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                </PieChart>
              </ChartContainer>
            </div>
          </div>
        </Section>

        <Section title="Copy to Clipboard">
          <Row>
            <Button variant="outline" size="sm" onClick={() => copyToClipboard('https://gitira.example.com/share/abc123')}>
              {isCopied ? 'Copied!' : 'Copy link'}
            </Button>
            <span style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>
              {isCopied ? 'Success state shown' : 'Click to copy test link'}
            </span>
          </Row>
        </Section>

        <Section title="FileUpload">
          <FileUpload maxFiles={3} maxSize={5 * 1024 * 1024} />
        </Section>

        <Section title="Form (react-hook-form)">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(() => {})} style={{ display: 'grid', gap: '12px' }}>
            <FormField
              control={form.control}
              name="name"
              rules={{ required: 'Name is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Type a name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit">Submit</Button>
          </form>
          </Form>
        </Section>

        <Section title="Admin patterns">
          <PageIntro
            eyebrow={en ? "IDENTITY & ACCESS" : "هویت و دسترسی"}
            description={
              en
                ? "Shared Gitira patterns composed from the Metronic components above."
                : "الگوهای مشترک گیتیرا که از کامپوننت‌های مترونیک بالا ساخته شده‌اند."
            }
            actions={<Button size="sm">{en ? "Primary action" : "عملیات اصلی"}</Button>}
          />
          <div style={{ display: 'grid', gap: '12px', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))' }}>
            <KpiCard
              label={en ? "Users" : "کاربران"}
              value="1,284"
              detail={en ? "All accounts" : "همه حساب‌ها"}
              icon={Users}
              href={`/${lang}/admin/users`}
            />
            <KpiCard
              label={en ? "Opportunity queue" : "صف فرصت‌ها"}
              value="37"
              detail={en ? "Drafts and revisions" : "پیش‌نویس‌ها و نسخه‌ها"}
              icon={ClipboardList}
            />
            <KpiCard
              label={en ? "Suggestions inbox" : "صندوق پیشنهادها"}
              value="—"
              detail={en ? "Loading sample" : "نمونهٔ در حال بارگذاری"}
              icon={Inbox}
              loading
            />
            <KpiCard
              label={en ? "Recorded events" : "رویدادهای ثبت‌شده"}
              value="9,410"
              detail={en ? "All activity" : "همه فعالیت‌ها"}
              icon={Activity}
            />
          </div>
          <Row>
            <StatusBadge value="draft" en={en} />
            <StatusBadge value="pending_review" en={en} />
            <StatusBadge value="published" en={en} />
            <StatusBadge value="rejected" en={en} />
            <StatusBadge value="needs_revision" en={en} />
            <StatusBadge value="independently_verified" en={en} />
            <StatusBadge value="applied" en={en} />
            <StatusBadge value="rolled_back" en={en} />
            <StatusBadge value="unknown_value" en={en} />
          </Row>
          <div style={{ display: 'grid', gap: '12px', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))' }}>
            <EmptyState
              icon={Inbox}
              title={en ? "No records found" : "موردی یافت نشد"}
              description={
                en ? "Try a different filter or clear the search." : "فیلتر دیگری را امتحان کنید یا جست‌وجو را پاک کنید."
              }
              action={
                <Button size="sm" variant="outline">
                  {en ? "Clear filters" : "پاک کردن فیلترها"}
                </Button>
              }
            />
            <ErrorState en={en} onRetry={() => undefined} />
            <ErrorState en={en} denied />
          </div>
          <BulkActionBar count={2} en={en} onClear={() => undefined}>
            <Button size="sm" variant="outline">
              {en ? "Activate" : "فعال‌سازی"}
            </Button>
            <Button size="sm" variant="destructive">
              {en ? "Deactivate" : "غیرفعال‌سازی"}
            </Button>
          </BulkActionBar>
          <Row>
            <Button size="sm" variant="destructive" onClick={() => setConfirmOpen(true)}>
              {en ? "Open confirm dialog" : "باز کردن دیالوگ تأیید"}
            </Button>
            <ConfirmDialog
              open={confirmOpen}
              onOpenChange={setConfirmOpen}
              title={en ? "Deactivate 2 selected accounts?" : "۲ حساب انتخاب‌شده غیرفعال شوند؟"}
              description={
                en
                  ? "This is a demonstration of the confirmation pattern. No request is sent."
                  : "این نمایش الگوی تأیید است؛ درخواستی ارسال نمی‌شود."
              }
              confirmLabel={en ? "Confirm" : "تأیید"}
              cancelLabel={en ? "Cancel" : "انصراف"}
              onConfirm={() => setConfirmOpen(false)}
              destructive
            />
          </Row>
        </Section>

        <Section title="AdminDataTable (bilingual labels)">
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <Button size="sm" variant="outline" onClick={() => setDataGridEmpty((v) => !v)}>
              Toggle empty ({String(dataGridEmpty)})
            </Button>
            <DataGridColumnVisibility table={table} trigger={<Button size="sm" variant="outline">Columns</Button>} />
          </div>
          <AdminDataTable
            table={table}
            recordCount={dataGridData.length}
            en={en}
            tableLayout={{ columnsVisibility: true }}
          />
        </Section>
      </div>
    </div>
  );
}
