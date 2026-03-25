#!/usr/bin/env python3
"""
Sales Graph Generator for POS System
Reads JSON data from stdin, generates a bar or line chart using matplotlib,
and writes the PNG bytes to stdout.

Usage:
    python generate_graph.py <type>   (type = 'bar' or 'line')
    (JSON data is piped via stdin)
"""

import sys
import json
import io
import matplotlib
matplotlib.use('Agg')  # Non-interactive backend (no display needed)
import matplotlib.pyplot as plt
import matplotlib.ticker as mticker
import numpy as np

def format_inr(value, _pos=None):
    """Format a number as Indian Rupees with ₹ symbol."""
    if value >= 1_00_000:
        return f'₹{value/1_00_000:.1f}L'
    elif value >= 1_000:
        return f'₹{value/1_000:.1f}K'
    return f'₹{value:.0f}'


def generate_bar_chart(data, title, date_label):
    dates       = [d['date'] for d in data]
    sales       = [d.get('sales', d.get('total_revenue', 0)) or 0 for d in data]
    profits     = [d.get('profit', d.get('gross_profit', 0)) or 0 for d in data]

    # Reverse so oldest date is on the left
    dates   = dates[::-1]
    sales   = sales[::-1]
    profits = profits[::-1]

    n = len(dates)
    x = np.arange(n)
    width = 0.38

    # ------ Figure setup ------
    fig, ax = plt.subplots(figsize=(max(12, n * 0.9), 6))
    fig.patch.set_facecolor('#f8fafc')
    ax.set_facecolor('#f8fafc')

    bars_sales  = ax.bar(x - width/2, sales,  width, label='Total Sales',  color='#3b82f6', alpha=0.88, zorder=3)
    bars_profit = ax.bar(x + width/2, profits, width, label='Gross Profit', color='#10b981', alpha=0.88, zorder=3)

    # Value labels on bars
    for bar in bars_sales:
        h = bar.get_height()
        if h > 0:
            ax.text(bar.get_x() + bar.get_width()/2, h + max(sales)*0.01,
                    format_inr(h), ha='center', va='bottom', fontsize=7, color='#1e40af', fontweight='bold')

    for bar in bars_profit:
        h = bar.get_height()
        if h > 0:
            ax.text(bar.get_x() + bar.get_width()/2, h + max(sales)*0.01,
                    format_inr(h), ha='center', va='bottom', fontsize=7, color='#065f46', fontweight='bold')

    ax.set_xlabel('Date', fontsize=11, labelpad=8, color='#374151')
    ax.set_ylabel('Amount (₹)', fontsize=11, labelpad=8, color='#374151')
    ax.set_title(title, fontsize=14, fontweight='bold', pad=16, color='#111827')
    ax.set_xticks(x)
    ax.set_xticklabels(dates, rotation=40, ha='right', fontsize=8, color='#374151')
    ax.yaxis.set_major_formatter(mticker.FuncFormatter(format_inr))
    ax.tick_params(colors='#374151')
    ax.legend(framealpha=0.6, fontsize=10)
    ax.grid(axis='y', linestyle='--', alpha=0.45, zorder=0)
    ax.spines[['top','right']].set_visible(False)

    fig.text(0.99, 0.01, f'Period: {date_label}', ha='right', va='bottom',
             fontsize=8, color='#6b7280', style='italic')

    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=150, bbox_inches='tight')
    plt.close(fig)
    buf.seek(0)
    return buf.read()


def generate_line_chart(data, title, date_label):
    dates       = [d['date'] for d in data]
    sales       = [d.get('sales', d.get('total_revenue', 0)) or 0 for d in data]
    profits     = [d.get('profit', d.get('gross_profit', 0)) or 0 for d in data]
    orders      = [d.get('orders', d.get('total_orders', 0)) or 0 for d in data]

    # Reverse so oldest is on the left
    dates   = dates[::-1]
    sales   = sales[::-1]
    profits = profits[::-1]
    orders  = orders[::-1]

    n = len(dates)
    x = np.arange(n)

    # ------ Figure with secondary y-axis ------
    fig, ax1 = plt.subplots(figsize=(max(12, n * 0.9), 6))
    fig.patch.set_facecolor('#f8fafc')
    ax1.set_facecolor('#f8fafc')

    # Sales line
    ln1, = ax1.plot(x, sales, '-o', color='#3b82f6', linewidth=2.2,
                    markersize=6, label='Total Sales', zorder=4)
    ax1.fill_between(x, sales, alpha=0.10, color='#3b82f6')

    # Profit line
    ln2, = ax1.plot(x, profits, '-s', color='#10b981', linewidth=2.2,
                    markersize=6, label='Gross Profit', zorder=4)
    ax1.fill_between(x, profits, alpha=0.10, color='#10b981')

    # Data labels
    for i, (s, p) in enumerate(zip(sales, profits)):
        ax1.annotate(format_inr(s), (x[i], s), textcoords='offset points',
                     xytext=(0, 8), ha='center', fontsize=7, color='#1e40af', fontweight='bold')

    # Secondary axis — Orders
    ax2 = ax1.twinx()
    ln3, = ax2.plot(x, orders, '--D', color='#f59e0b', linewidth=1.6,
                    markersize=5, label='Orders', zorder=3, alpha=0.85)
    ax2.set_ylabel('Number of Orders', fontsize=10, color='#b45309', labelpad=8)
    ax2.tick_params(axis='y', colors='#b45309')
    ax2.spines['right'].set_edgecolor('#f59e0b')

    ax1.set_xlabel('Date', fontsize=11, labelpad=8, color='#374151')
    ax1.set_ylabel('Amount (₹)', fontsize=11, labelpad=8, color='#374151')
    ax1.set_title(title, fontsize=14, fontweight='bold', pad=16, color='#111827')
    ax1.set_xticks(x)
    ax1.set_xticklabels(dates, rotation=40, ha='right', fontsize=8, color='#374151')
    ax1.yaxis.set_major_formatter(mticker.FuncFormatter(format_inr))
    ax1.tick_params(colors='#374151')
    ax1.grid(axis='y', linestyle='--', alpha=0.40, zorder=0)
    ax1.spines[['top']].set_visible(False)

    # Combined legend
    lines = [ln1, ln2, ln3]
    labels = [l.get_label() for l in lines]
    ax1.legend(lines, labels, loc='upper left', framealpha=0.6, fontsize=10)

    fig.text(0.99, 0.01, f'Period: {date_label}', ha='right', va='bottom',
             fontsize=8, color='#6b7280', style='italic')

    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=150, bbox_inches='tight')
    plt.close(fig)
    buf.seek(0)
    return buf.read()


def main():
    if len(sys.argv) < 2:
        sys.stderr.write('Usage: generate_graph.py <bar|line>\n')
        sys.exit(1)

    graph_type = sys.argv[1].lower()

    # Read JSON from stdin
    raw = sys.stdin.read()
    payload = json.loads(raw)

    daily_data = payload.get('daily_data', [])
    start_date = payload.get('start_date', '')
    end_date   = payload.get('end_date', '')

    if not daily_data:
        sys.stderr.write('No data provided\n')
        sys.exit(2)

    # Build date label for footer
    if start_date and end_date:
        date_label = f'{start_date}  →  {end_date}'
    elif start_date:
        date_label = f'From {start_date}'
    elif end_date:
        date_label = f'Until {end_date}'
    else:
        date_label = 'All Time'

    title_type = 'Bar' if graph_type == 'bar' else 'Line'
    title = f'Daily Sales & Profit — {title_type} Chart'

    if graph_type == 'bar':
        png_bytes = generate_bar_chart(daily_data, title, date_label)
    else:
        png_bytes = generate_line_chart(daily_data, title, date_label)

    # Write PNG bytes to stdout (binary mode)
    sys.stdout.buffer.write(png_bytes)


if __name__ == '__main__':
    main()
