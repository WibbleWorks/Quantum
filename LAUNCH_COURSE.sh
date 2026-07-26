#!/bin/bash

# Quantum Computing Course Launcher
# ================================

echo "🚀 Quantum Computing Course - Launch Script"
echo "=========================================="
echo ""

# Check if we're in the right directory
if [ ! -d "quantum-course" ]; then
    echo "❌ Please run this script from the Quantum directory"
    echo "   cd /Users/cedwards/Git/playground/Quantum"
    echo "   ./LAUNCH_COURSE.sh"
    exit 1
fi

cd quantum-course

echo "✅ Course directory: $(pwd)"
echo ""

echo "📦 Course Files:"
echo "----------------"
ls -lh *.html *.css *.js 2>/dev/null | awk '{print $9, "(" $5 ")"}'
echo ""

echo "🎯 Available Options:"
echo "--------------------"
echo "1) Open in default browser (simple)"
echo "2) Start local web server (recommended)"
echo "3) Show course information"
echo "4) Exit"
echo ""

read -p "Select option (1-4): " choice

echo ""

case $choice in
    1)
        echo "🌐 Opening index.html in default browser..."
        if [[ "$OSTYPE" == "darwin"* ]]; then
            open index.html
        elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
            xdg-open index.html
        elif [[ "$OSTYPE" == "cygwin"* || "$OSTYPE" == "msys"* ]]; then
            start index.html
        else
            echo "❌ Browser not detected. Please open index.html manually."
        fi
        ;;
    2)
        echo "🌐 Starting local web server..."
        echo "📊 Press Ctrl+C to stop the server"
        echo "🔗 Open: http://localhost:8000"
        echo ""
        python3 -m http.server 8000
        ;;
    3)
        echo "ℹ️  Quantum Computing Course Information"
        echo "==================================="
        echo ""
        echo "🎓 Course: Quantum Computing Mastery - From 101 to PhD"
        echo "📚 Total Lessons: 26 (1..26 contiguous, validator-checked)"
        echo "⏱️  Estimated Time: 20-25 hours across all 5 levels"
        echo "🎮 Interactive Features: Bloch sphere, double-slit, gate/circuit simulators"
        echo "📊 Adaptive Learning: per-concept mastery, weak-area re-quiz, multi-select + ordering question types (Phase 4)"
        echo "💾 Progress Saving: Automatic (localStorage)"
        echo "🌐 Offline Capable: Yes"
        echo ""
        echo "📁 Files (live sizes - refreshed on each run):"
        ls -lh *.html *.css *.js 2>/dev/null | awk '{printf "  • %s (%s)\n", $9, $5}'
        echo ""
        echo "📚 Docs (current source of truth):"
        echo "  • docs/AUTHORING_GUIDE.md    - bars for adding/editing lessons"
        echo "  • docs/CRITICAL_REVIEW.md    - the bug + content review that drove Phases 1-4"
        echo "  • docs/CONTENT_IMPROVEMENT_ROADMAP.md - the 5-phase plan (Phases 1-4 done; Phase 5=this)"
        echo ""
        echo "🚀 To start: open index.html in your browser (option 1 or 2 above)"
        ;;
    4)
        echo "👋 Goodbye!"
        exit 0
        ;;
    *)
        echo "❌ Invalid option. Please select 1-4."
        exit 1
        ;;
esac

echo ""
echo "✅ Done!"
