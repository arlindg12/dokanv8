import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/db';
import { logActivity } from '@/lib/activity-logger';
import { getLogContext } from '@/lib/get-log-context';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('createdAt', { ascending: false });

    if (error) {
      console.error('Fetch suppliers error:', error);
      return NextResponse.json([]);
    }

    const suppliers = (data || []).map(s => ({
      id: s.id,
      name: s.name,
      contact: s.contact || s.phone || '',
      email: s.email || '',
      address: s.address || '',
      balance: s.balance || 0,
      createdAt: s.createdAt || s.created_at || new Date().toISOString(),
      updatedAt: s.updatedAt || s.updated_at || new Date().toISOString(),
    }));
    
    return NextResponse.json(suppliers);
  } catch (error) {
    console.error('Fetch suppliers error:', error);
    return NextResponse.json([]);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const context = getLogContext(request);
    
    const insertData: Record<string, unknown> = {
      name: body.name,
      contact: body.contact || body.phone || '',
      email: body.email || '',
      address: body.address || '',
      balance: Number(body.balance) || 0,
    };
    
    console.log('Creating supplier:', insertData);
    
    const { data, error } = await supabase
      .from('suppliers')
      .insert([insertData])
      .select()
      .single();

    if (error) {
      console.error('Supabase insert error:', error);
      return NextResponse.json({ 
        error: 'Failed to create supplier',
        details: error.message 
      }, { status: 500 });
    }

    console.log('Supplier created:', data);
    
    // Log activity (async, non-blocking)
    logActivity('suppliers', data.id, 'create', null, data, context);

    return NextResponse.json({
      id: data.id,
      name: data.name,
      contact: data.contact || '',
      email: data.email || '',
      address: data.address || '',
      balance: data.balance || 0,
      createdAt: data.createdAt || data.created_at || new Date().toISOString(),
      updatedAt: data.updatedAt || data.updated_at || new Date().toISOString(),
    });
  } catch (error) {
    console.error('Create supplier error:', error);
    return NextResponse.json({ 
      error: 'Failed to create supplier',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;
    const context = getLogContext(request);

    if (!id) {
      return NextResponse.json({ error: 'Supplier ID is required' }, { status: 400 });
    }

    // Get old data first for logging
    const { data: oldData } = await supabase
      .from('suppliers')
      .select('*')
      .eq('id', id)
      .single();

    const update: Record<string, unknown> = {};
    if (updateData.name !== undefined) update.name = updateData.name;
    if (updateData.contact !== undefined) update.contact = updateData.contact;
    if (updateData.email !== undefined) update.email = updateData.email;
    if (updateData.address !== undefined) update.address = updateData.address;
    if (updateData.balance !== undefined) update.balance = updateData.balance;

    const { data, error } = await supabase
      .from('suppliers')
      .update(update)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    
    // Log activity (async, non-blocking)
    logActivity('suppliers', id, 'update', oldData, data, context);

    return NextResponse.json({
      id: data.id,
      name: data.name,
      contact: data.contact,
      email: data.email,
      address: data.address,
      balance: data.balance,
      createdAt: data.createdAt || data.created_at,
      updatedAt: data.updatedAt || data.updated_at,
    });
  } catch (error) {
    console.error('Update supplier error:', error);
    return NextResponse.json({ error: 'Failed to update supplier' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const context = getLogContext(request);

    if (!id) {
      return NextResponse.json({ error: 'Supplier ID is required' }, { status: 400 });
    }

    // Get old data before delete for logging
    const { data: oldData } = await supabase
      .from('suppliers')
      .select('*')
      .eq('id', id)
      .single();

    const { error } = await supabase
      .from('suppliers')
      .delete()
      .eq('id', id);

    if (error) throw error;
    
    // Log activity (async, non-blocking)
    logActivity('suppliers', id, 'delete', oldData, null, context);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete supplier error:', error);
    return NextResponse.json({ error: 'Failed to delete supplier' }, { status: 500 });
  }
}
