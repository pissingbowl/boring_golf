import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Shirt,
  ShoppingBag,
  Check,
  Plus,
  Minus,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SwagItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: "polo" | "hat" | "jacket" | "accessories";
  sizes: string[];
  colors: string[];
  customizable: boolean;
  imageUrl?: string;
}

interface CartItem {
  item: SwagItem;
  size: string;
  color: string;
  quantity: number;
  customText?: string;
}

const swagCatalog: SwagItem[] = [
  {
    id: "polo-classic",
    name: "Classic Tournament Polo",
    description: "Performance fabric polo with moisture-wicking technology. Perfect for the course.",
    price: 75,
    category: "polo",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Navy", "White", "Forest Green", "Black"],
    customizable: true,
  },
  {
    id: "polo-premium",
    name: "Premium Players Polo",
    description: "Ultra-soft pima cotton blend with subtle texture. Elevated style for any occasion.",
    price: 95,
    category: "polo",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Heather Grey", "Navy", "Burgundy"],
    customizable: true,
  },
  {
    id: "hat-structured",
    name: "Structured Performance Cap",
    description: "Classic 6-panel design with adjustable strap. Embroidered trip logo.",
    price: 35,
    category: "hat",
    sizes: ["One Size"],
    colors: ["Navy", "White", "Black", "Khaki"],
    customizable: true,
  },
  {
    id: "hat-rope",
    name: "Vintage Rope Hat",
    description: "Throwback style with rope detail across the brim. Limited edition.",
    price: 40,
    category: "hat",
    sizes: ["One Size"],
    colors: ["Navy/White", "Green/White", "Black/Gold"],
    customizable: true,
  },
  {
    id: "jacket-quarter",
    name: "Quarter-Zip Pullover",
    description: "Lightweight layering piece for cool mornings. Brushed interior.",
    price: 85,
    category: "jacket",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Navy", "Charcoal", "Black"],
    customizable: true,
  },
  {
    id: "jacket-vest",
    name: "Performance Vest",
    description: "Wind-resistant vest with stretch side panels. Core warmth without bulk.",
    price: 90,
    category: "jacket",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Navy", "Black", "Graphite"],
    customizable: true,
  },
  {
    id: "towel",
    name: "Tour Caddie Towel",
    description: "Tri-fold microfiber towel with carabiner clip. Essential gear.",
    price: 25,
    category: "accessories",
    sizes: ["One Size"],
    colors: ["Navy", "White", "Black"],
    customizable: true,
  },
  {
    id: "headcover",
    name: "Driver Headcover",
    description: "Premium leather-look headcover with magnetic closure. Trip logo embroidered.",
    price: 45,
    category: "accessories",
    sizes: ["Driver", "Fairway", "Hybrid"],
    colors: ["Navy/White", "Black/Gold"],
    customizable: true,
  },
];

const categoryLabels: Record<string, string> = {
  polo: "Polos",
  hat: "Hats",
  jacket: "Outerwear",
  accessories: "Accessories",
};

function SwagCard({
  item,
  onAddToCart,
}: {
  item: SwagItem;
  onAddToCart: (item: SwagItem) => void;
}) {
  return (
    <Card
      className="group hover-elevate cursor-pointer"
      onClick={() => onAddToCart(item)}
      data-testid={`swag-card-${item.id}`}
    >
      <CardContent className="p-4">
        <div className="aspect-square bg-muted rounded-md mb-3 flex items-center justify-center">
          <Shirt className="h-12 w-12 text-muted-foreground/40" />
        </div>
        <div className="space-y-1">
          <h3 className="font-medium text-sm leading-tight">{item.name}</h3>
          <p className="text-xs text-muted-foreground line-clamp-2">
            {item.description}
          </p>
          <div className="flex items-center justify-between pt-2">
            <span className="font-semibold">${item.price}</span>
            <Badge variant="secondary" className="text-xs">
              {item.colors.length} colors
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ItemConfigDialog({
  item,
  open,
  onOpenChange,
  onConfirm,
}: {
  item: SwagItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (cartItem: CartItem) => void;
}) {
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [customText, setCustomText] = useState("");

  const handleConfirm = () => {
    if (!item || !size || !color) return;
    onConfirm({
      item,
      size,
      color,
      quantity,
      customText: customText || undefined,
    });
    setSize("");
    setColor("");
    setQuantity(1);
    setCustomText("");
    onOpenChange(false);
  };

  if (!item) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{item.description}</p>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Size</Label>
              <Select value={size} onValueChange={setSize}>
                <SelectTrigger data-testid="select-swag-size">
                  <SelectValue placeholder="Select size" />
                </SelectTrigger>
                <SelectContent>
                  {item.sizes.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Color</Label>
              <Select value={color} onValueChange={setColor}>
                <SelectTrigger data-testid="select-swag-color">
                  <SelectValue placeholder="Select color" />
                </SelectTrigger>
                <SelectContent>
                  {item.colors.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {item.customizable && (
            <div className="space-y-2">
              <Label htmlFor="customText">
                Personalization{" "}
                <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="customText"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="e.g., Player name or initials"
                maxLength={20}
                data-testid="input-swag-custom"
              />
              <p className="text-xs text-muted-foreground">
                Max 20 characters. Will be embroidered on item.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label>Quantity</Label>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                data-testid="button-qty-minus"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-12 text-center text-lg font-medium">
                {quantity}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setQuantity((q) => q + 1)}
                data-testid="button-qty-plus"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="pt-4 border-t flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-xl font-bold">${item.price * quantity}</p>
            </div>
            <Button
              onClick={handleConfirm}
              disabled={!size || !color}
              data-testid="button-add-to-order"
            >
              <ShoppingBag className="h-4 w-4 mr-2" />
              Add to Order
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface BoringSwagProps {
  tripId: string;
  tripName?: string;
}

export function BoringSwag({ tripId, tripName }: BoringSwagProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedItem, setSelectedItem] = useState<SwagItem | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const { toast } = useToast();

  const filteredItems =
    selectedCategory === "all"
      ? swagCatalog
      : swagCatalog.filter((item) => item.category === selectedCategory);

  const handleAddToCart = (cartItem: CartItem) => {
    setCart((prev) => [...prev, cartItem]);
    toast({
      title: "Added to order",
      description: `${cartItem.quantity}x ${cartItem.item.name} (${cartItem.color}, ${cartItem.size})`,
    });
  };

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.item.price * item.quantity,
    0
  );
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSubmitOrder = () => {
    toast({
      title: "Order submitted",
      description: `${cartItemCount} items totaling $${cartTotal} have been added to your trip merchandise.`,
    });
    setCart([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">Boring Swag Shop</h2>
          <p className="text-sm text-muted-foreground">
            Premium customized gear for {tripName || "your trip"}
          </p>
        </div>

        {cart.length > 0 && (
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm text-muted-foreground">
                {cartItemCount} items
              </p>
              <p className="font-semibold">${cartTotal}</p>
            </div>
            <Button onClick={handleSubmitOrder} data-testid="button-submit-swag-order">
              <Check className="h-4 w-4 mr-2" />
              Submit Order
            </Button>
          </div>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        <Button
          variant={selectedCategory === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedCategory("all")}
          data-testid="filter-all"
        >
          All
        </Button>
        {Object.entries(categoryLabels).map(([key, label]) => (
          <Button
            key={key}
            variant={selectedCategory === key ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(key)}
            data-testid={`filter-${key}`}
          >
            {label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredItems.map((item) => (
          <SwagCard
            key={item.id}
            item={item}
            onAddToCart={() => setSelectedItem(item)}
          />
        ))}
      </div>

      {cart.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              Current Order ({cartItemCount} items)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {cart.map((cartItem, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between gap-4 py-2 border-b last:border-0"
                  data-testid={`cart-item-${index}`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {cartItem.item.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {cartItem.color} / {cartItem.size}
                      {cartItem.customText && ` / "${cartItem.customText}"`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      ${cartItem.item.price * cartItem.quantity}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Qty: {cartItem.quantity}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <ItemConfigDialog
        item={selectedItem}
        open={!!selectedItem}
        onOpenChange={(open) => !open && setSelectedItem(null)}
        onConfirm={handleAddToCart}
      />
    </div>
  );
}
