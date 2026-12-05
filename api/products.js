export async function GET(request) {
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/piprime_products?select=*`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });

    if (!res.ok) throw new Error("فشل جلب البيانات");
    
    const products = await res.json();

    const fixed = products.map(p => {
      let stock = 0;
      if (p.stock !== null && p.stock !== undefined) {
        stock = p.stock;
      } else if (p.variants && Array.isArray(p.variants)) {
        stock = p.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
      }
      return { ...p, stock };
    });

    return Response.json({ products: fixed });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
