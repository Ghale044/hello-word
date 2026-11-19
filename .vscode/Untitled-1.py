count = int(input("how many marks?"))
total = 0.0

for i in range(1,4):
    mark = float(input("Enter mark: "))
    total += mark

average = total/count
print("average:",format(average,'.2f'))

if average>= 40:
    print("pass")
else:
    print("fail")