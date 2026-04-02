class MyceliumNetwork {
    constructor(container) {
        this.container = container;
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.container.appendChild(this.canvas);

        this.hyphae = []; // Mycelium threads
        this.nodes = [];
        this.mousePos = { x: 0, y: 0 };
        this.hoveredNodes = [];

        this.setupCanvas();
        this.generateMycelium();
        this.setupEventListeners();
        this.animate();
    }

    setupCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;

        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
            this.generateMycelium();
        });
    }

    generateMycelium() {
        this.hyphae = [];
        this.nodes = [];

        // Create balanced mycelium colonies with better distribution
        const colonyCount = 15;
        
        // Divide screen into grid for better distribution
        const cols = 5;
        const rows = 3;
        const cellWidth = this.canvas.width / cols;
        const cellHeight = this.canvas.height / rows;
        
        for (let c = 0; c < colonyCount; c++) {
            // Distribute colonies across grid
            const gridX = (c % cols);
            const gridY = Math.floor(c / cols);
            
            // Random position within grid cell
            const startX = gridX * cellWidth + Math.random() * cellWidth;
            const startY = gridY * cellHeight + Math.random() * cellHeight;
            
            // Create branching mycelium from this point
            this.growMycelium(startX, startY, Math.random() * Math.PI * 2, 0, 120);
        }
    }

    growMycelium(x, y, angle, depth, maxDepth) {
        if (depth > maxDepth) return;

        const length = Math.random() * 45 + 25;
        const endX = x + Math.cos(angle) * length;
        const endY = y + Math.sin(angle) * length;

        // Add hypha (thread)
        this.hyphae.push({
            startX: x,
            startY: y,
            endX: endX,
            endY: endY,
            thickness: Math.max(0.6, 2.8 - depth * 0.012),
            opacity: Math.max(0.2, 0.75 - depth * 0.004),
            glow: 0
        });

        // Add node at end
        this.nodes.push({
            x: endX,
            y: endY,
            radius: Math.random() * 2 + 1,
            glow: 0,
            targetGlow: 0,
            pulsePhase: Math.random() * Math.PI * 2
        });

        // Balanced branch probability
        const branchProbability = Math.max(0.4, 0.72 - depth * 0.003);
        
        if (Math.random() < branchProbability) {
            // Main branch continues
            const angleVariation = (Math.random() - 0.5) * 0.45;
            this.growMycelium(endX, endY, angle + angleVariation, depth + 1, maxDepth);
            
            // Create side branches
            if (Math.random() < 0.45) {
                const branchAngle = angle + (Math.random() > 0.5 ? 1 : -1) * (Math.PI / 4.5 + Math.random() * Math.PI / 5);
                this.growMycelium(endX, endY, branchAngle, depth + 1, maxDepth);
            }
        }
    }

    setupEventListeners() {
        document.addEventListener('mousemove', (e) => {
            this.mousePos.x = e.clientX;
            this.mousePos.y = e.clientY;

            // Check for hovered nodes
            this.hoveredNodes = [];
            const interactionRadius = 100;

            for (let node of this.nodes) {
                const dx = node.x - this.mousePos.x;
                const dy = node.y - this.mousePos.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < interactionRadius) {
                    node.targetGlow = 1 - (distance / interactionRadius);
                    this.hoveredNodes.push(node);
                } else {
                    node.targetGlow = 0;
                }
            }

            // Glow nearby hyphae
            for (let hypha of this.hyphae) {
                const midX = (hypha.startX + hypha.endX) / 2;
                const midY = (hypha.startY + hypha.endY) / 2;
                const dx = midX - this.mousePos.x;
                const dy = midY - this.mousePos.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < interactionRadius) {
                    hypha.glow = 1 - (distance / interactionRadius);
                } else {
                    hypha.glow = Math.max(0, hypha.glow - 0.05);
                }
            }
        });

        document.addEventListener('mouseleave', () => {
            this.nodes.forEach(node => {
                node.targetGlow = 0;
            });
            this.hyphae.forEach(hypha => {
                hypha.glow = 0;
            });
        });
    }

    drawMycelium() {
        // Draw hyphae (threads)
        for (let hypha of this.hyphae) {
            // Base thread
            this.ctx.strokeStyle = `rgba(155, 155, 155, ${hypha.opacity * 0.75})`;
            this.ctx.lineWidth = hypha.thickness;
            this.ctx.lineCap = 'round';
            this.ctx.beginPath();
            this.ctx.moveTo(hypha.startX, hypha.startY);
            this.ctx.lineTo(hypha.endX, hypha.endY);
            this.ctx.stroke();

            // Glow effect
            if (hypha.glow > 0.1) {
                this.ctx.strokeStyle = `rgba(255, 255, 0, ${hypha.glow * 0.55})`;
                this.ctx.lineWidth = hypha.thickness + hypha.glow * 3.5;
                this.ctx.beginPath();
                this.ctx.moveTo(hypha.startX, hypha.startY);
                this.ctx.lineTo(hypha.endX, hypha.endY);
                this.ctx.stroke();
            }
        }

        // Draw nodes
        for (let node of this.nodes) {
            const pulse = Math.sin(node.pulsePhase) * 0.18 + 0.82;
            const baseRadius = node.radius * pulse;

            // Smooth glow transition
            node.glow += (node.targetGlow - node.glow) * 0.15;

            // Glow
            if (node.glow > 0.1) {
                const glowRadius = baseRadius + node.glow * 22;
                const gradient = this.ctx.createRadialGradient(
                    node.x, node.y, 0,
                    node.x, node.y, glowRadius
                );
                gradient.addColorStop(0, `rgba(255, 255, 0, ${node.glow * 0.75})`);
                gradient.addColorStop(0.5, `rgba(91, 79, 255, ${node.glow * 0.45})`);
                gradient.addColorStop(1, `rgba(91, 79, 255, 0)`);

                this.ctx.fillStyle = gradient;
                this.ctx.beginPath();
                this.ctx.arc(node.x, node.y, glowRadius, 0, Math.PI * 2);
                this.ctx.fill();
            }

            // Node core
            const coreGradient = this.ctx.createRadialGradient(
                node.x - baseRadius * 0.3, node.y - baseRadius * 0.3, 0,
                node.x, node.y, baseRadius
            );
            coreGradient.addColorStop(0, `rgba(195, 195, 195, ${0.87 + node.glow * 0.13})`);
            coreGradient.addColorStop(1, `rgba(145, 145, 145, ${0.67 + node.glow * 0.33})`);

            this.ctx.fillStyle = coreGradient;
            this.ctx.beginPath();
            this.ctx.arc(node.x, node.y, baseRadius, 0, Math.PI * 2);
            this.ctx.fill();

            // Update pulse
            node.pulsePhase += 0.02;
        }
    }

    animate() {
        // Clear canvas
        this.ctx.fillStyle = 'rgba(250, 250, 250, 0.2)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawMycelium();

        requestAnimationFrame(() => this.animate());
    }
}

// Initialize mycelium network when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('myceliumContainer');
    new MyceliumNetwork(container);
});
