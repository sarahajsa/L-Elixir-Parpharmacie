import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { formatPrice } from "@/data/products";

export type InvoiceLine = {
  id?: number | string;
  name: string;
  quantity: number;
  unitPrice: number;
};

export type InvoiceData = {
  orderId: number;
  createdAt?: string;
  statusLabel?: string;
  customerName?: string;
  customerEmail?: string;
  paymentMethod?: string;
  shippingAddress?: string;
  shippingFee?: number;
  cashTax?: number;
  lines: InvoiceLine[];
  totalPaid: number;
};

function computeInvoiceTotals(inv: InvoiceData) {
  const itemsSubtotal = inv.lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const shippingFee = inv.shippingFee ?? 0;
  const cashTax = inv.cashTax ?? 0;
  const totalPaid = inv.totalPaid;
  const expectedWithoutDiscount = itemsSubtotal + shippingFee + cashTax;
  const discount = Math.max(0, expectedWithoutDiscount - totalPaid);
  return { itemsSubtotal, shippingFee, cashTax, discount, totalPaid };
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: InvoiceData | null;
};

const OrderInvoiceDialog = ({ open, onOpenChange, invoice }: Props) => {
  const totals = invoice ? computeInvoiceTotals(invoice) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Facture — Commande #{invoice?.orderId ?? "—"}</DialogTitle>
        </DialogHeader>

        {!invoice || !totals ? (
          <p className="text-sm text-muted-foreground">Aucune donnée.</p>
        ) : (
          <div className="space-y-4">
            <Card className="p-4 rounded-2xl border-border/50">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs uppercase text-muted-foreground">Client</p>
                  <p className="font-medium">{invoice.customerName ?? "—"}</p>
                  <p className="text-xs text-muted-foreground">{invoice.customerEmail ?? ""}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-muted-foreground">Paiement</p>
                  <p className="font-medium">{invoice.paymentMethod ?? "—"}</p>
                  {invoice.statusLabel && <p className="text-xs text-muted-foreground mt-1">Statut: {invoice.statusLabel}</p>}
                  {invoice.createdAt && <p className="text-xs text-muted-foreground">Date: {invoice.createdAt}</p>}
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs uppercase text-muted-foreground">Livraison</p>
                  <p className="text-sm">{invoice.shippingAddress ?? "—"}</p>
                </div>
              </div>
            </Card>

            <div className="overflow-x-auto rounded-2xl border border-border/50">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="p-3 font-medium">Article</th>
                    <th className="p-3 font-medium text-right">Qté</th>
                    <th className="p-3 font-medium text-right">PU</th>
                    <th className="p-3 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.lines.map((l, idx) => (
                    <tr key={l.id ?? idx} className="border-t border-border/40">
                      <td className="p-3">{l.name}</td>
                      <td className="p-3 text-right">{l.quantity}</td>
                      <td className="p-3 text-right">{formatPrice(l.unitPrice)}</td>
                      <td className="p-3 text-right font-medium">{formatPrice(l.unitPrice * l.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Card className="p-5 rounded-2xl border-border/50">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sous-total articles</span>
                  <span className="font-medium">{formatPrice(totals.itemsSubtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Livraison</span>
                  <span className="font-medium">{formatPrice(totals.shippingFee)}</span>
                </div>
                {totals.cashTax > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Taxe (paiement à la livraison)</span>
                    <span className="font-medium">{formatPrice(totals.cashTax)}</span>
                  </div>
                )}
                {totals.discount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Réduction</span>
                    <span className="font-semibold text-primary">−{formatPrice(totals.discount)}</span>
                  </div>
                )}
                <div className="border-t border-border pt-2 flex justify-between">
                  <span className="font-bold">Total payé</span>
                  <span className="font-bold">{formatPrice(totals.totalPaid)}</span>
                </div>
              </div>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default OrderInvoiceDialog;

