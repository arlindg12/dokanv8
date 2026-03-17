import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/db';
import { logActivity } from '@/lib/activity-logger';
import { getLogContext } from '@/lib/get-log-context';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*');

    if (error) {
      console.error('Fetch categories error:', error);
      return NextResponse.json([]);
    }

    // Return just the category names for compatibility
    const categories = (data || []).map(c => ({
      id: c.id,
      name: c.name,
    }));
    
    return NextResponse.json(categories);
  } catch (error) {
    console.error('Fetch categories error:', error);
    return NextResponse.json([]);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const context = getLogContext(request);
    
    const { data, error } = await supabase
      .from('categories')
      .insert([{ name: body.name }])
      .select()
      .single();

    if (error) throw error;
    
    // Log activity to centralized logging system
    logActivity('categories', data.id, 'create', null, {
      name: body.name,
    }, context);
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('Create category error:', error);
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get('name');
    const context = getLogContext(request);
    
    if (!name) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }

    // Get category data before delete for logging
    const { data: oldData } = await supabase
      .from('categories')
      .select('*')
      .eq('name', name)
      .single();

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('name', name);

    if (error) throw error;
    
    // Log activity to centralized logging system
    if (oldData) {
      logActivity('categories', oldData.id, 'delete', oldData, null, context);
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete category error:', error);
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 });
  }
}
