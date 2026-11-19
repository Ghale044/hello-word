#read student id and full name from each line and print a simple database
name = input("enter a name to search for:").strip().lower
file = open("names.txt","r")
count = 0
for line in file:
    name = line.strip().lower()
    if name == name:
        count = count + 1
file.close()
print("The name appears", count, "time(s).")
