import gajendra from '../assets/teachers/gajendra.webp'
import shraddha from '../assets/teachers/shraddha.webp'
import varun from '../assets/teachers/varun.webp'
import chaiorcode from '../assets/teachers/chaiorcode.jpg'
import lovebabbar from '../assets/teachers/lovebabbar.webp'
import pradeepgiri from '../assets/teachers/pradeepgiri.jpeg'
import striver from '../assets/teachers/striver.jpg'
import bharatacharya from '../assets/teachers/bharatacharya.jpeg'

// Links that start with /results are searches: the teacher's own channel could not be confirmed
export const TEACHERS = {
  ENGINEERING: [
    { name: "Gajendra Purohit", image: gajendra, url: "https://www.youtube.com/@gajendrapurohit", tag: "Maths" },
    { name: "Pradeep Giri", image: pradeepgiri, url: "https://www.youtube.com/@pradeepgiriacademy", tag: "Engineering" },
    { name: "Chai aur Code", image: chaiorcode, url: "https://www.youtube.com/@chaiaurcode", tag: "Web Dev" },
    { name: "Love Babbar", image: lovebabbar, url: "https://www.youtube.com/@codehelp", tag: "DSA & CP" },
    { name: "Shraddha Khapra", image: shraddha, url: "https://www.youtube.com/@ApnaCollegeOfficial", tag: "DSA" },
    { name: "Gate Smashers", image: varun, url: "https://www.youtube.com/@gatesmashers", tag: "CS Core" },
    { name: "Striver", image: striver, url: "https://www.youtube.com/@takeUforward", tag: "DSA" },
    { name: "Bharat Acharya", image: bharatacharya, url: "https://www.youtube.com/@bharatacharya", tag: "Hardware" }
  ],
  JEE: [
    { name: "Alakh Pandey", image: "https://yt3.googleusercontent.com/0yuTL60JmgnwMzixAx9lhwLXlNKHjic3Q2bhiPuOj-b4qtUfoMbORdq0yKGEqix5Zo_DKXww=s900-c-k-c0x00ffffff-no-rj", url: "https://www.youtube.com/@PhysicsWallah", tag: "Physics" },
    { name: "Pankaj Sijairya", image: "https://yt3.googleusercontent.com/kc_0Uk_Ef80Sx5kjX8LmopfA9udoAO5_np1xJg4kQyBH0QwofEhfsr-Y_nlDupkOGcDDSQjZ9A=s900-c-k-c0x00ffffff-no-rj", url: "https://www.youtube.com/@PankajsirChemistry", tag: "Chemistry" },
    { name: "Neha Agrawal", image: "https://yt3.googleusercontent.com/ytc/AIdro_n-EgLbL4dig86w-ErI8afPtJaWAzp61FnehCuRgJBShYQ=s900-c-k-c0x00ffffff-no-rj", url: "https://www.youtube.com/results?search_query=Neha+Agrawal+mathematically+inclined", tag: "Maths" },
    { name: "Mohit Goenka", image: "https://yt3.googleusercontent.com/ytc/AIdro_n7jPLWvflSqn4AipOFDEsvfRZ2p6rdavfbd4UCfhQyhw=s900-c-k-c0x00ffffff-no-rj", url: "https://www.youtube.com/@Eduniti", tag: "Physics" },
    { name: "Aman Dhattarwal", image: "https://yt3.googleusercontent.com/Pu4tOoOIwq-MSZ1J1-GQuWbEaDppYESaE9uIMTaTXybQD8xFyRmCawPucKeOVuE4iN385CYn5g=s900-c-k-c0x00ffffff-no-rj", url: "https://www.youtube.com/@AmanDhattarwal", tag: "Guidance" },
    { name: "Nitin Vijay", image: null, url: "https://www.youtube.com/@motionnvsir", tag: "Physics" }
  ],
  NEET: [
    { name: "Garima Goel", image: "https://yt3.googleusercontent.com/NZqIuP5HhkB_8MGgJkNowspCty9RE7utquNwTgnILR1A_lEOt8cjAFnOcpGwUZeSAqblAIiEsQ=s900-c-k-c0x00ffffff-no-rj", url: "https://www.youtube.com/@GarimaGoelBiology", tag: "Biology" },
    { name: "Seep Pahuja", image: "https://yt3.googleusercontent.com/oX2tIo8IiC5sRNZR63AtbMLx5NWh_zSZY10GntbL2vz1JgsuEhPfN5FwooHZ34pl3CG85CmL5gg=s900-c-k-c0x00ffffff-no-rj", url: "https://www.youtube.com/@SeepPahuja", tag: "Biology" },
    { name: "Gaurav Gupta", image: "https://yt3.googleusercontent.com/cdFUNwjl4ChzGy3qklr1gtrmGXqcIz6LsJXFkJnQLoZ4QXTEBXFFhQEF-tIVnonc5hDnf1K0jQ=s900-c-k-c0x00ffffff-no-rj", url: "https://www.youtube.com/@GauravGuptaPhysics", tag: "Physics" },
    { name: "VT Sir", image: "https://yt3.googleusercontent.com/pE0JAyucsKBzzdhyhfzu0_KHEKhuQai82M3t0V-D3ZEyCxOFIGUB2DKqC7XeX_wnrvGki8gSkn0=s900-c-k-c0x00ffffff-no-rj", url: "https://www.youtube.com/results?search_query=VT+Sir+NEET+chemistry", tag: "Chemistry" },
    { name: "Dr. Najeeb", image: null, url: "https://www.youtube.com/@DoctorNajeeb", tag: "Medical" },
    { name: "Tarun Sir", image: "https://yt3.googleusercontent.com/uIE1Dr_VwN6wyGHYqI54Kkl1UsjHGF2Kts9FxTJS9O4es9QcY1VK6UbI_1gOtLn1POhAZ5SnLQ=s900-c-k-c0x00ffffff-no-rj", url: "https://www.youtube.com/results?search_query=Tarun+Sir+NEET+biology", tag: "Biology" }
  ]
};
