import plotly.graph_objects as go
import plotly.express as px
import numpy as np

# Data for the Airbnb clone modules
modules_data = {
    "modules": [
        {"name": "Homepage", "features": ["Search Bar", "Category Scroll", "Featured Listings", "Footer Links"]},
        {"name": "Search Results", "features": ["Filters", "Map View", "Property Cards", "Pagination"]},
        {"name": "Property Details", "features": ["Image Gallery", "Booking Form", "Host Info", "Reviews"]},
        {"name": "Authentication", "features": ["Login", "Register", "Forgot Password", "Verification"]},
        {"name": "User Dashboard", "features": ["Trips", "Wishlists", "Messages", "Settings"]},
        {"name": "Host Dashboard", "features": ["Add Listing", "Manage Properties", "Booking Requests", "Earnings"]},
        {"name": "Mobile Layout", "features": ["Bottom Nav", "Swipeable Categories", "Compact Filters", "Full-Screen Gallery"]}
    ]
}

# Create better spaced network layout positions
modules = modules_data["modules"]
positions = {}
positions["Homepage"] = (0, 0)
positions["Authentication"] = (-3, 2)
positions["Search Results"] = (3, 2)
positions["Property Details"] = (0, -3)
positions["User Dashboard"] = (-4, -1)
positions["Host Dashboard"] = (4, -1)
positions["Mobile Layout"] = (0, 3)

# Define connections with directional flow
connections = [
    ("Homepage", "Search Results"),
    ("Homepage", "Authentication"),
    ("Homepage", "Mobile Layout"),
    ("Search Results", "Property Details"),
    ("Authentication", "User Dashboard"),
    ("Authentication", "Host Dashboard"),
    ("Property Details", "Authentication"),
    ("User Dashboard", "Property Details"),
    ("Host Dashboard", "Property Details"),
    ("Mobile Layout", "Search Results"),
    ("Mobile Layout", "Property Details"),
    ("Mobile Layout", "User Dashboard"),
    ("Mobile Layout", "Host Dashboard")
]

# Create the figure
fig = go.Figure()

# Add directional arrows for connections
for start, end in connections:
    x0, y0 = positions[start]
    x1, y1 = positions[end]
    
    # Calculate arrow position (80% along the line)
    arrow_x = x0 + 0.8 * (x1 - x0)
    arrow_y = y0 + 0.8 * (y1 - y0)
    
    # Add connection line
    fig.add_trace(go.Scatter(
        x=[x0, x1, None],
        y=[y0, y1, None],
        mode='lines',
        line=dict(color='rgba(80, 80, 80, 0.6)', width=2),
        showlegend=False,
        hoverinfo='skip'
    ))
    
    # Add arrow marker
    angle = np.arctan2(y1 - y0, x1 - x0) * 180 / np.pi
    fig.add_annotation(
        x=arrow_x,
        y=arrow_y,
        ax=0, ay=0,
        axref='x', ayref='y',
        text='►',
        showarrow=False,
        font=dict(color='rgba(80, 80, 80, 0.8)', size=12),
        textangle=angle
    )

# Add module nodes with improved design
colors = ['#1FB8CD', '#DB4545', '#2E8B57', '#5D878F', '#D2BA4C', '#B4413C', '#964325']

for i, module in enumerate(modules):
    name = module["name"]
    features = module["features"]
    x, y = positions[name]
    
    # Create comprehensive hover text with features
    feature_list = "<br>".join([f"• {feature[:12]}..." if len(feature) > 12 else f"• {feature}" for feature in features])
    hover_text = f"<b>{name}</b><br><br>Key Features:<br>{feature_list}"
    
    # Add larger node with better text
    fig.add_trace(go.Scatter(
        x=[x],
        y=[y],
        mode='markers+text',
        marker=dict(
            size=100,
            color=colors[i % len(colors)],
            line=dict(width=4, color='white'),
            opacity=0.9
        ),
        text=name.replace(" ", "<br>"),
        textposition="middle center",
        textfont=dict(size=12, color='white', family="Arial Black"),
        name=name,
        hovertext=hover_text,
        hoverinfo='text',
        showlegend=False
    ))

# Add feature annotations around nodes for key modules
key_modules = ["Homepage", "Search Results", "Property Details"]
for module in modules:
    if module["name"] in key_modules:
        x, y = positions[module["name"]]
        features = module["features"][:2]  # Show first 2 features
        for j, feature in enumerate(features):
            offset_x = 1.2 if j == 0 else -1.2
            offset_y = 0.5 if j == 0 else -0.5
            fig.add_annotation(
                x=x + offset_x,
                y=y + offset_y,
                text=f"• {feature[:10]}..." if len(feature) > 10 else f"• {feature}",
                showarrow=True,
                arrowhead=2,
                arrowsize=1,
                arrowwidth=1,
                arrowcolor='rgba(100, 100, 100, 0.5)',
                font=dict(size=9, color='#333333'),
                bgcolor='rgba(255, 255, 255, 0.8)',
                bordercolor='rgba(200, 200, 200, 0.8)',
                borderwidth=1
            )

# Update layout with improved spacing
fig.update_layout(
    title="Airbnb 2025 Clone App Structure",
    xaxis=dict(
        showgrid=False,
        zeroline=False,
        showticklabels=False,
        range=[-5, 5]
    ),
    yaxis=dict(
        showgrid=False,
        zeroline=False,
        showticklabels=False,
        range=[-4, 4]
    ),
    plot_bgcolor='rgba(248, 248, 248, 0.3)',
    hovermode='closest'
)

# Save as PNG and SVG
fig.write_image("airbnb_flow.png")
fig.write_image("airbnb_flow.svg", format="svg")

print("Enhanced chart saved successfully as airbnb_flow.png and airbnb_flow.svg")