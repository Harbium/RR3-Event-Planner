import { supabase } from '../supabase.js';

// Dietary requirements to pick from, for forms.
export async function listDietaryRequirements() {
  const { data, error } = await supabase
    .from('dietary_requirements')
    .select('requirement_id, requirement_name')
    .order('requirement_id');
  if (error) throw error;
  return data.map((r) => ({ id: r.requirement_id, name: r.requirement_name }));
}
