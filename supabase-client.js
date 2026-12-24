import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const SUPABASE_URL = "https://fdnlhipnmjpczyfwzpsz.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_8PuyUkCZs_qtKZGBAXRohQ_BJVhurxq";
export const ADMIN_USER_ID = "2199a523-73cc-427f-9b22-71f408e41802";
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
