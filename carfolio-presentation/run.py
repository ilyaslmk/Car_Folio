from app import app

if __name__ == "__main__":
    print("==============================================================")
    print("  CARFOLIO — Site Vitrine & Présentation Institutionnelle     ")
    print("  Accès local : http://localhost:5000                         ")
    print("  Région : Tétouan · M'diq · Fnideq                          ")
    print("==============================================================")
    app.run(host="0.0.0.0", port=5000, debug=True)
